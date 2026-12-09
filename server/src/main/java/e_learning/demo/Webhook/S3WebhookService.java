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
    private final String secret;

    public S3WebhookService(
            ObjectMapper objectMapper,
            StringRedisTemplate redisTemplate,
            @Value("${webhook.s3.secret:}") String secret) {
        this.objectMapper = objectMapper;
        this.redisTemplate = redisTemplate;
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

        boolean duplicate = isDuplicate(eventId);

        log.info("Received S3 webhook eventId={} type={} bucket={} key={} size={} etag={} duplicate={}",
                eventId, detailType, bucket, objectKey, size, etag, duplicate);

        return new WebhookResponse(true, eventId, duplicate);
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
            Boolean firstSeen = this.redisTemplate.opsForValue()
                    .setIfAbsent(DEDUPE_PREFIX + eventId, "1", DEDUPE_TTL);
            return !Boolean.TRUE.equals(firstSeen);
        } catch (RuntimeException ex) {
            log.warn("Could not deduplicate S3 webhook event {}: {}", eventId, ex.getMessage());
            return false;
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
