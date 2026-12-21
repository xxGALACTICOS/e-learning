package e_learning.demo.Upload;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Upload.dtos.CreateUploadRequest;
import e_learning.demo.Upload.dtos.UploadIntent;
import e_learning.demo.Upload.dtos.UploadResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.config.AwsProperties;
import jakarta.persistence.EntityNotFoundException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

@Service
public class UploadService {

    private static final Duration IDEMPOTENCY_TTL = Duration.ofHours(24);
    private static final String KEY_PREFIX = "upload:idempotency:";

    private final S3Presigner s3Presigner;
    private final AwsProperties awsProperties;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final CourseRepository courseRepository;
    private final PendingUploadRepository pendingUploadRepository;
    private final SectionRepository sectionRepository;
    private final LessonRepository lessonRepository;
    private final CourseAuthorizationService courseAuthorizationService;

    public UploadService(
            S3Presigner s3Presigner,
            AwsProperties awsProperties,
            StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            CourseRepository courseRepository,
            PendingUploadRepository pendingUploadRepository,
            SectionRepository sectionRepository,
            LessonRepository lessonRepository,
            CourseAuthorizationService courseAuthorizationService) {
        this.s3Presigner = s3Presigner;
        this.awsProperties = awsProperties;
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.courseRepository = courseRepository;
        this.pendingUploadRepository = pendingUploadRepository;
        this.sectionRepository = sectionRepository;
        this.lessonRepository = lessonRepository;
        this.courseAuthorizationService = courseAuthorizationService;
    }

    @Transactional
    public UploadResponse createUpload(String idempotencyKey, CreateUploadRequest request, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, request.courseId());
        return createUpload(idempotencyKey, request);
    }

    @Transactional
    public UploadResponse createUpload(String idempotencyKey, CreateUploadRequest request) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new BadRequestException("Idempotency-Key header is required");
        }
        if (request.type() == LessonType.QUIZ) {
            throw new BadRequestException("Quiz uploads are not supported yet");
        }
        if (!this.courseRepository.existsById(request.courseId())) {
            throw new EntityNotFoundException("Course not found: " + request.courseId());
        }
        if (this.sectionRepository.findByIdAndCourse_Id(request.sectionId(), request.courseId()).isEmpty()) {
            throw new EntityNotFoundException("Section not found in this course: " + request.sectionId());
        }
        if (request.lessonId() != null && !this.lessonRepository.findByIdAndCourseId(request.lessonId(), request.courseId()).isPresent()) {
            throw new EntityNotFoundException("Lesson not found in this course: " + request.lessonId());
        }
        ensureBucketConfigured();

        String cacheKey = KEY_PREFIX + idempotencyKey;
        UploadIntent proposed = new UploadIntent(
                buildObjectKey(request),
                request.fileName(),
                request.contentType(),
                request.sizeBytes(),
                request.courseId(),
                request.type(),
                request.lessonName(),
                request.lessonDescription(),
                request.sectionId(),
                request.position(),
                request.lessonId());

        Boolean stored = this.redisTemplate.opsForValue()
                .setIfAbsent(cacheKey, serialize(proposed), IDEMPOTENCY_TTL);

        UploadIntent effective = proposed;
        boolean replayed = !Boolean.TRUE.equals(stored);

        if (replayed) {
            String existing = this.redisTemplate.opsForValue().get(cacheKey);
            if (existing != null) {
                effective = deserialize(existing);
                if (!effective.matches(request)) {
                    throw new ConflictException(
                            "Idempotency-Key was already used with a different upload payload");
                }
            } else {
                this.redisTemplate.opsForValue().set(cacheKey, serialize(proposed), IDEMPOTENCY_TTL);
                replayed = false;
            }
        }

        // Persist the upload intent so the S3 webhook can confirm it later and
        // create the material + lesson as a single chain.
        final UploadIntent toPersist = effective;
        PendingUpload pending = this.pendingUploadRepository.findByObjectKey(toPersist.objectKey())
                .orElseGet(() -> this.pendingUploadRepository.save(toPendingUpload(toPersist)));

        String presignedUrl = presignPut(effective.objectKey(), effective.contentType());
        int expiryMinutes = this.awsProperties.s3().presignedUrlExpiryMinutes();

        return new UploadResponse(
                pending.getId(),
                presignedUrl,
                effective.objectKey(),
                "PUT",
                expiryMinutes * 60L,
                Map.of("Content-Type", effective.contentType()),
                replayed);
    }

    private PendingUpload toPendingUpload(UploadIntent intent) {
        return new PendingUpload(
                intent.objectKey(),
                intent.fileName(),
                intent.contentType(),
                intent.sizeBytes(),
                intent.courseId(),
                intent.type(),
                intent.lessonName(),
                intent.lessonDescription(),
                intent.sectionId(),
                intent.position(),
                intent.lessonId());
    }

    private String buildObjectKey(CreateUploadRequest request) {
        String folder = switch (request.type()) {
            case TUTORIAL -> "tutorials";
            case ATTACHMENT -> "attachments";
            case HOMEWORK -> "homeworks";
            case QUIZ -> throw new BadRequestException("Quiz uploads are not supported");
        };
        return "courses/%s/%s/%s-%s".formatted(
                request.courseId(),
                folder,
                UUID.randomUUID(),
                sanitizeFileName(request.fileName()));
    }

    private String presignPut(String objectKey, String contentType) {
        PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(this.awsProperties.s3().bucket())
                .key(objectKey)
                .contentType(contentType)
                .build();

        return this.s3Presigner.presignPutObject(builder -> builder
                .signatureDuration(Duration.ofMinutes(this.awsProperties.s3().presignedUrlExpiryMinutes()))
                .putObjectRequest(putObjectRequest))
                .url()
                .toString();
    }

    private String sanitizeFileName(String fileName) {
        String normalized = fileName.replace('\\', '/');
        String baseName = normalized.substring(normalized.lastIndexOf('/') + 1);
        String sanitized = baseName.replaceAll("[^\\p{L}\\p{N}._-]", "_");
        if (sanitized.isBlank()) {
            sanitized = "file";
        }
        return sanitized.length() > 120
                ? sanitized.substring(sanitized.length() - 120)
                : sanitized;
    }

    private void ensureBucketConfigured() {
        if (this.awsProperties.s3() == null
                || this.awsProperties.s3().bucket() == null
                || this.awsProperties.s3().bucket().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "AWS_S3_BUCKET is not configured");
        }
    }

    private String serialize(UploadIntent intent) {
        try {
            return this.objectMapper.writeValueAsString(intent);
        } catch (JacksonException ex) {
            throw new IllegalStateException("Failed to serialize upload intent", ex);
        }
    }

    private UploadIntent deserialize(String value) {
        try {
            return this.objectMapper.readValue(value, UploadIntent.class);
        } catch (JacksonException ex) {
            throw new IllegalStateException("Failed to read stored upload intent", ex);
        }
    }
}
