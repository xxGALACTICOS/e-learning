package e_learning.demo.Webhook;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import e_learning.demo.Upload.UploadConfirmationService;
import e_learning.demo.Upload.UploadConfirmationService.ConfirmationOutcome;
import e_learning.demo.Upload.UploadConfirmationService.S3ObjectCreatedEvent;
import e_learning.demo.Upload.UploadProgressService;
import e_learning.demo.Webhook.dtos.WebhookResponse;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class S3WebhookService {

    private static final Logger log = LoggerFactory.getLogger(S3WebhookService.class);
    private static final Duration DEDUPE_TTL = Duration.ofDays(7);
    private static final String DEDUPE_PREFIX = "webhook:s3:event:";

    private final ObjectMapper objectMapper;
    private final StringRedisTemplate redisTemplate;
    private final UploadConfirmationService uploadConfirmationService;
    private final UploadProgressService uploadProgressService;
    private final String secret;

    public S3WebhookService(
            ObjectMapper objectMapper,
            StringRedisTemplate redisTemplate,
            UploadConfirmationService uploadConfirmationService,
            UploadProgressService uploadProgressService,
            @Value("${webhook.s3.secret:}") String secret) {
        this.objectMapper = objectMapper;
        this.redisTemplate = redisTemplate;
        this.uploadConfirmationService = uploadConfirmationService;
        this.uploadProgressService = uploadProgressService;
        this.secret = secret;
    }

    public WebhookResponse handle(String providedSecret, String payload) {
        verifySecret(providedSecret);

        JsonNode root = this.objectMapper.readTree(payload);

        String eventId = textOrNull(root, "id");
        String detailType = textOrNull(root, "detail-type");
        JsonNode detail = root.path("detail");
        String bucket = textOrNull(detail.path("bucket"), "name");
        JsonNode object = detail.path("object");
        String objectKey = decodeObjectKey(textOrNull(object, "key"));
        long size = object.path("size").asLong(-1);
        // EventBridge S3 events use lowercase "etag"; keep "eTag" as a fallback.
        String etag = textOrNull(object, "etag");
        if (etag == null) {
            etag = textOrNull(object, "eTag");
        }

        // Fast-path dedupe (best effort). DB confirmation is the source of truth.
        boolean duplicateEvent = isDuplicate(eventId);
        log.info("Received S3 webhook eventId={} type={} bucket={} key={} size={} etag={} duplicateEvent={}",
                eventId, detailType, bucket, objectKey, size, etag, duplicateEvent);

        if (duplicateEvent) {
            return WebhookResponse.duplicate(eventId);
        }

        S3ObjectCreatedEvent event = new S3ObjectCreatedEvent(
                eventId,
                bucket,
                objectKey,
                size >= 0 ? size : null,
                etag);

        ConfirmationOutcome outcome = this.uploadConfirmationService.confirmIfPending(event);

        // Mark event as seen only after successful handling so transient failures can be retried by AWS.
        markSeen(eventId);

        if (outcome.uploadId() != null && outcome.status() != ConfirmationOutcome.Status.IGNORED) {
            this.uploadProgressService.publishCompleted(outcome.uploadId(), outcome.elapsedMillis(), outcome.lessonId());
        }

        return switch (outcome.status()) {
            case CONFIRMED -> WebhookResponse.confirmed(eventId, false, outcome.lessonId(), outcome.materialId());
            case ALREADY_CONFIRMED -> WebhookResponse.confirmed(eventId, true, outcome.lessonId(), outcome.materialId());
            case IGNORED -> WebhookResponse.ignored(eventId);
        };
    }

    private void verifySecret(String providedSecret) {
        if (!StringUtils.hasText(this.secret)) {
            return;
        }
        if (providedSecret == null || !MessageDigest.isEqual(
                providedSecret.getBytes(StandardCharsets.UTF_8),
                this.secret.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid webhook secret");
        }
    }

    private boolean isDuplicate(String eventId) {
        if (eventId == null) {
            return false;
        }
        try {
            return Boolean.TRUE.equals(this.redisTemplate.hasKey(DEDUPE_PREFIX + eventId));
        } catch (RuntimeException ex) {
            // Fail-open on dedupe infra issues; DB confirmation is still idempotent by object key.
            log.warn("Could not check dedupe for S3 webhook event {}: {}", eventId, ex.getMessage());
            return false;
        }
    }

    private void markSeen(String eventId) {
        if (eventId == null) {
            return;
        }
        try {
            this.redisTemplate.opsForValue().set(DEDUPE_PREFIX + eventId, "1", DEDUPE_TTL);
        } catch (RuntimeException ex) {
            log.warn("Could not mark S3 webhook event as seen {}: {}", eventId, ex.getMessage());
        }
    }

    private static String decodeObjectKey(String objectKey) {
        if (objectKey == null) {
            return null;
        }
        try {
            return URLDecoder.decode(objectKey, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return objectKey;
        }
    }

    private static String textOrNull(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}
