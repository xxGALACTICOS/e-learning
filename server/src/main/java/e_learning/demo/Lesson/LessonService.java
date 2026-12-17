package e_learning.demo.Lesson;

import java.time.Duration;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Types.Attachment.Attachment;
import e_learning.demo.Lesson.Types.Attachment.AttachmentRepository;
import e_learning.demo.Lesson.Types.Homework.Homework;
import e_learning.demo.Lesson.Types.Homework.HomeworkRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.Lesson.dtos.CreateLessonFromUploadRequest;
import e_learning.demo.Lesson.dtos.CreateLessonRequest;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.Lesson.dtos.LessonWatchResponse;
import e_learning.demo.Lesson.dtos.UpdateLessonRequest;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.config.AwsProperties;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.user.Role;
import jakarta.persistence.EntityNotFoundException;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

@Service
public class LessonService {

    private static final long MAX_VIDEO_CHUNK_BYTES = 2L * 1024L * 1024L;
    private static final Pattern BYTE_RANGE_PATTERN = Pattern.compile("^bytes=(\\d*)-(\\d*)$");

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final TutorialRepository tutorialRepository;
    private final AttachmentRepository attachmentRepository;
    private final HomeworkRepository homeworkRepository;
    private final AwsProperties awsProperties;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final StreamTokenService streamTokenService;
    private final EnrollmentService enrollmentService;
    private final CourseAuthorizationService courseAuthorizationService;

    public LessonService(
            LessonRepository lessonRepository,
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            HomeworkRepository homeworkRepository,
            AwsProperties awsProperties,
            S3Client s3Client,
            S3Presigner s3Presigner,
            StreamTokenService streamTokenService,
            EnrollmentService enrollmentService,
            CourseAuthorizationService courseAuthorizationService) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.homeworkRepository = homeworkRepository;
        this.awsProperties = awsProperties;
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.streamTokenService = streamTokenService;
        this.enrollmentService = enrollmentService;
        this.courseAuthorizationService = courseAuthorizationService;
    }

    public Lesson createLesson(CreateLessonRequest request) {
        Course course = this.courseRepository.findById(request.courseId())
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + request.courseId()));

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                request.type(),
                requireSection(request.sectionId(), request.courseId()),
                request.position(),
                request.materialId(),
                course);
        return this.lessonRepository.save(lesson);
    }

    @Transactional
    public Lesson createLessonFromUpload(String courseId, CreateLessonFromUploadRequest request, AuthenticatedUser actor) {
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, courseId);

        String materialId = switch (request.type()) {
            case TUTORIAL -> createTutorialMaterial(request);
            case ATTACHMENT -> createAttachment(request);
            case HOMEWORK -> createHomework(request);
            case QUIZ -> throw new BadRequestException("Create quiz lessons through the quiz endpoint");
        };

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                request.type(),
                requireSection(request.sectionId(), courseId),
                request.position(),
                materialId,
                course);

        Lesson saved = this.lessonRepository.save(lesson);
        saved.setCourseId(course.getId());
        return saved;
    }

    public Lesson getLessonById(String id) {
        return this.lessonRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<Lesson> getLessonsByCourse(String courseId) {
        requireCourse(courseId);
        return this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
    }

    @Transactional(readOnly = true)
    public Lesson getLessonByCourse(String courseId, String lessonId) {
        requireCourse(courseId);
        return this.lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + lessonId));
    }

    @Transactional(readOnly = true)
    public LessonDetailResponse getLessonDetails(String courseId, String lessonId) {
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        MaterialInfo material = resolveMaterial(lesson);
        return LessonDetailResponse.from(
                lesson,
                material.objectKey(),
                material.url(),
                material.contentType(),
                material.sizeBytes());
    }

    /** Public/student-safe lesson metadata that never leaks raw S3 URLs, YouTube links, or S3 paths. */
    @Transactional(readOnly = true)
    public LessonDetailResponse getSafeLessonDetails(String courseId, String lessonId) {
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        MaterialInfo material = resolveMaterial(lesson);
        return LessonDetailResponse.from(
                lesson,
                null,
                null,
                material.contentType(),
                material.sizeBytes());
    }

    @Transactional(readOnly = true)
    public LessonWatchResponse getLessonWatch(String courseId, String lessonId, AuthenticatedUser actor) {
        requireCourse(courseId);
        this.enrollmentService.requireEnrollment(actor.phone(), courseId);
        return buildProtectedWatchResponse(courseId, lessonId, actor, true);
    }

    @Transactional(readOnly = true)
    public List<Lesson> getLessonsByCourseForActor(String courseId, AuthenticatedUser actor) {
        requireReadAccess(courseId, actor);
        return getLessonsByCourse(courseId);
    }

    @Transactional(readOnly = true)
    public LessonDetailResponse getLessonDetailsForActor(String courseId, String lessonId, AuthenticatedUser actor) {
        requireReadAccess(courseId, actor);
        if (actor.role() == Role.STUDENT) {
            return getSafeLessonDetails(courseId, lessonId);
        }
        return getLessonDetails(courseId, lessonId);
    }

    private void requireReadAccess(String courseId, AuthenticatedUser actor) {
        if (actor.role() == Role.ADMIN) {
            requireCourse(courseId);
        } else if (actor.role() == Role.TEACHER) {
            this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        } else {
            requireCourse(courseId);
            this.enrollmentService.requireEnrollment(actor.phone(), courseId);
        }
    }

    /** Teacher/admin material preview. Enforces course ownership in the service layer. */
    @Transactional(readOnly = true)
    public LessonWatchResponse getLessonPreview(String courseId, String lessonId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        return buildProtectedWatchResponse(courseId, lessonId, actor, false);
    }

    /**
     * Test-only watch resolver (no enrollment check). Used by e2e_tests.
     */
    @Transactional(readOnly = true)
    public LessonWatchResponse getLessonWatchForTest(String courseId, String lessonId) {
        requireCourse(courseId);
        return buildLegacyPresignedWatchResponse(courseId, lessonId);
    }

    /**
     * Streams protected S3 material bytes directly through the backend after verifying the
     * user-bound stream token and active enrollment/ownership. Never exposes S3 presigned URLs.
     */
    @Transactional(readOnly = true)
    public ProtectedMaterialStream openProtectedStream(
            String courseId,
            String lessonId,
            String streamToken,
            String rangeHeader,
            AuthenticatedUser actor) {
        this.streamTokenService.validateStreamToken(streamToken, actor.id(), courseId, lessonId);
        requireReadAccess(courseId, actor);

        Lesson lesson = getLessonByCourse(courseId, lessonId);
        MaterialInfo material = resolveMaterial(lesson);
        if (!StringUtils.hasText(material.objectKey())) {
            throw new BadRequestException("Lesson material is not stored as a streamable file");
        }

        String bucket = this.awsProperties.s3().bucket();
        long totalLength = resolveObjectSize(bucket, material.objectKey(), material.sizeBytes());
        if (totalLength <= 0) {
            throw new BadRequestException("Lesson material is empty");
        }

        String contentType = StringUtils.hasText(material.contentType())
                ? material.contentType()
                : "application/octet-stream";
        boolean isMediaStream = lesson.getType() == LessonType.TUTORIAL
                || contentType.toLowerCase().startsWith("video/")
                || contentType.toLowerCase().startsWith("audio/");

        long start = 0L;
        long end = totalLength - 1L;
        boolean partial = false;

        if (StringUtils.hasText(rangeHeader)) {
            Matcher matcher = BYTE_RANGE_PATTERN.matcher(rangeHeader.trim());
            if (matcher.matches()) {
                String startGroup = matcher.group(1);
                String endGroup = matcher.group(2);
                if (StringUtils.hasText(startGroup)) {
                    start = Long.parseLong(startGroup);
                    end = StringUtils.hasText(endGroup)
                            ? Math.min(Long.parseLong(endGroup), totalLength - 1L)
                            : totalLength - 1L;
                } else if (StringUtils.hasText(endGroup)) {
                    long suffixLength = Long.parseLong(endGroup);
                    start = Math.max(0L, totalLength - suffixLength);
                    end = totalLength - 1L;
                }
                if (start >= totalLength || start > end) {
                    throw new RangeNotSatisfiableException(totalLength);
                }
                if (isMediaStream && !StringUtils.hasText(endGroup)) {
                    end = Math.min(end, start + MAX_VIDEO_CHUNK_BYTES - 1L);
                }
                partial = true;
            }
        } else if (isMediaStream && totalLength > MAX_VIDEO_CHUNK_BYTES) {
            // Even without a Range header, never dump an entire video in one unchunked response.
            start = 0L;
            end = MAX_VIDEO_CHUNK_BYTES - 1L;
            partial = true;
        }

        GetObjectRequest.Builder getBuilder = GetObjectRequest.builder()
                .bucket(bucket)
                .key(material.objectKey());
        if (partial) {
            getBuilder.range("bytes=" + start + "-" + end);
        }

        ResponseInputStream<GetObjectResponse> objectStream = this.s3Client.getObject(getBuilder.build());
        long contentLength = (end - start) + 1L;
        return new ProtectedMaterialStream(
                objectStream,
                partial ? HttpStatus.PARTIAL_CONTENT : HttpStatus.OK,
                contentType,
                contentLength,
                start,
                end,
                totalLength);
    }

    private long resolveObjectSize(String bucket, String objectKey, Long knownSize) {
        if (knownSize != null && knownSize > 0) {
            return knownSize;
        }
        HeadObjectResponse head = this.s3Client.headObject(HeadObjectRequest.builder()
                .bucket(bucket)
                .key(objectKey)
                .build());
        return head.contentLength() != null ? head.contentLength() : 0L;
    }

    private LessonWatchResponse buildProtectedWatchResponse(
            String courseId,
            String lessonId,
            AuthenticatedUser actor,
            boolean redactObjectKey) {
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        MaterialInfo material = resolveMaterial(lesson);

        if (!StringUtils.hasText(material.objectKey())) {
            if (StringUtils.hasText(material.url())) {
                return new LessonWatchResponse(
                        lesson.getId(),
                        lesson.getMaterialId(),
                        null,
                        material.url(),
                        material.contentType(),
                        material.sizeBytes(),
                        0L);
            }
            throw new BadRequestException("Lesson material does not have an object key");
        }

        String token = this.streamTokenService.generateStreamToken(actor.id(), courseId, lessonId);
        String streamUrl = "/api/v1/courses/" + courseId + "/lessons/" + lessonId + "/stream?st=" + token;
        String safeObjectKey = redactObjectKey
                ? (lesson.getType() == LessonType.TUTORIAL ? null : extractDisplayFileName(material.objectKey()))
                : material.objectKey();

        return new LessonWatchResponse(
                lesson.getId(),
                lesson.getMaterialId(),
                safeObjectKey,
                streamUrl,
                material.contentType(),
                material.sizeBytes(),
                this.streamTokenService.getTtlSeconds());
    }

    private LessonWatchResponse buildLegacyPresignedWatchResponse(String courseId, String lessonId) {
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        MaterialInfo material = resolveMaterial(lesson);

        if (!StringUtils.hasText(material.objectKey())) {
            if (StringUtils.hasText(material.url())) {
                return new LessonWatchResponse(
                        lesson.getId(),
                        lesson.getMaterialId(),
                        null,
                        material.url(),
                        material.contentType(),
                        material.sizeBytes(),
                        0L);
            }
            throw new BadRequestException("Lesson material does not have an object key");
        }

        int expiryMinutes = this.awsProperties.s3() != null
                ? this.awsProperties.s3().presignedUrlExpiryMinutes()
                : 15;

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(this.awsProperties.s3().bucket())
                .key(material.objectKey())
                .build();

        String watchUrl = this.s3Presigner.presignGetObject(builder -> builder
                .signatureDuration(Duration.ofMinutes(expiryMinutes))
                .getObjectRequest(getObjectRequest))
                .url()
                .toString();

        return new LessonWatchResponse(
                lesson.getId(),
                lesson.getMaterialId(),
                material.objectKey(),
                watchUrl,
                material.contentType(),
                material.sizeBytes(),
                expiryMinutes * 60L);
    }

    private String extractDisplayFileName(String objectKey) {
        if (!StringUtils.hasText(objectKey)) return null;
        int idx = objectKey.lastIndexOf('/');
        return idx >= 0 ? objectKey.substring(idx + 1) : objectKey;
    }

    public record ProtectedMaterialStream(
            ResponseInputStream<GetObjectResponse> stream,
            HttpStatus status,
            String contentType,
            long contentLength,
            long rangeStart,
            long rangeEnd,
            long totalLength) {
    }

    public static class RangeNotSatisfiableException extends RuntimeException {
        private final long totalLength;

        public RangeNotSatisfiableException(long totalLength) {
            super("Requested range is not satisfiable");
            this.totalLength = totalLength;
        }

        public long getTotalLength() {
            return totalLength;
        }
    }

    @Transactional
    public Lesson replaceTutorialUrl(String courseId, String lessonId, String url, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        if (lesson.getType() != LessonType.TUTORIAL) throw new BadRequestException("Only tutorial lessons accept a video URL");
        String normalized = url == null ? "" : url.trim();
        boolean youtube = isSupportedYoutubeUrl(normalized);
        boolean directVideo = normalized.matches("(?i)^https?://\\S+\\.(mp4|webm|ogg|ogv|mov|m4v)([?#]\\S*)?$");
        if (!youtube && !directVideo) throw new BadRequestException("Provide a valid YouTube or direct video URL");
        Tutorial tutorial = new Tutorial(null, normalized, null, youtube ? "video/youtube" : "video/mp4");
        lesson.setMaterialId(tutorialRepository.save(tutorial).getId());
        return lessonRepository.save(lesson);
    }

    @Transactional
    public Lesson updateLesson(String courseId, String lessonId, UpdateLessonRequest request, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Lesson lesson = getLessonByCourse(courseId, lessonId);

        if (request.name() != null) {
            if (!StringUtils.hasText(request.name())) {
                throw new BadRequestException("name must not be blank");
            }
            lesson.setName(request.name().trim());
        }
        if (request.description() != null) {
            if (!StringUtils.hasText(request.description())) {
                throw new BadRequestException("description must not be blank");
            }
            lesson.setDescription(request.description().trim());
        }
        if (request.sectionId() != null) {
            lesson.setSection(requireSection(request.sectionId(), courseId));
        }
        if (request.position() != null) {
            if (request.position() < 1) {
                throw new BadRequestException("position must be >= 1");
            }
            lesson.setPosition(request.position());
        }

        Lesson saved = this.lessonRepository.save(lesson);
        saved.setCourseId(courseId);
        return saved;
    }

    @Transactional
    public void deleteLesson(String courseId, String lessonId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Lesson lesson = getLessonByCourse(courseId, lessonId);
        this.lessonRepository.delete(lesson);
    }

    private Section requireSection(String sectionId, String courseId) {
        return sectionRepository.findByIdAndCourse_Id(sectionId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Section not found in this course: " + sectionId));
    }

    private Course requireCourse(String courseId) {
        return this.courseRepository.findById(courseId)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + courseId));
    }

    private MaterialInfo resolveMaterial(Lesson lesson) {
        String materialId = lesson.getMaterialId();
        if (!StringUtils.hasText(materialId)) {
            return new MaterialInfo(null, null, null, null);
        }

        return switch (lesson.getType()) {
            case TUTORIAL -> this.tutorialRepository.findById(materialId)
                    .map(t -> new MaterialInfo(t.getObjectKey(), t.getUrl(), t.getContentType(), t.getSizeBytes()))
                    .orElse(new MaterialInfo(null, null, null, null));
            case ATTACHMENT -> this.attachmentRepository.findById(materialId)
                    .map(a -> new MaterialInfo(a.getObjectKey(), a.getUrl(), a.getContentType(), a.getSizeBytes()))
                    .orElse(new MaterialInfo(null, null, null, null));
            case HOMEWORK -> this.homeworkRepository.findById(materialId)
                    .map(h -> new MaterialInfo(h.getObjectKey(), h.getUrl(), h.getContentType(), h.getSizeBytes()))
                    .orElse(new MaterialInfo(null, null, null, null));
            case QUIZ -> new MaterialInfo(null, null, null, null);
        };
    }

    private String createTutorialMaterial(CreateLessonFromUploadRequest request) {
        boolean hasYoutube = StringUtils.hasText(request.youtubeUrl());
        boolean hasObjectKey = StringUtils.hasText(request.objectKey());
        boolean hasMaterialId = StringUtils.hasText(request.materialId());

        int modes = (hasYoutube ? 1 : 0) + (hasObjectKey ? 1 : 0) + (hasMaterialId ? 1 : 0);
        if (modes != 1) {
            throw new BadRequestException("Provide exactly one of youtubeUrl, objectKey, or materialId for a TUTORIAL lesson");
        }

        if (hasMaterialId) {
            Tutorial existing = this.tutorialRepository.findById(request.materialId().trim())
                    .orElseThrow(() -> new EntityNotFoundException("Tutorial material not found: " + request.materialId()));
            return existing.getId();
        }

        if (hasYoutube) {
            String url = request.youtubeUrl().trim();
            if (!isSupportedYoutubeUrl(url)) {
                throw new BadRequestException("youtubeUrl must be a valid YouTube link");
            }
            Tutorial tutorial = new Tutorial(null, url, null, "video/youtube");
            return this.tutorialRepository.save(tutorial).getId();
        }

        // objectKey: reuse existing uploaded material if present, otherwise create a new one.
        String objectKey = request.objectKey().trim();
        var existingByKey = this.tutorialRepository.findByObjectKey(objectKey);
        if (existingByKey.isPresent()) {
            return existingByKey.get().getId();
        }

        if (request.sizeBytes() == null || request.sizeBytes() < 1) {
            throw new BadRequestException("sizeBytes is required when objectKey is provided for a new upload");
        }
        Tutorial tutorial = new Tutorial(
                objectKey,
                buildPublicUrl(objectKey),
                request.sizeBytes(),
                request.contentType());
        return this.tutorialRepository.save(tutorial).getId();
    }

    private boolean isSupportedYoutubeUrl(String url) {
        String u = url.toLowerCase();
        return u.startsWith("https://www.youtube.com/") || u.startsWith("https://youtube.com/")
                || u.startsWith("https://youtu.be/") || u.startsWith("https://m.youtube.com/");
    }

    private String createAttachment(CreateLessonFromUploadRequest request) {
        requireUploadedObject(request, "ATTACHMENT");
        Attachment attachment = new Attachment(
                request.objectKey().trim(),
                buildPublicUrl(request.objectKey().trim()),
                request.sizeBytes(),
                request.contentType());
        return this.attachmentRepository.save(attachment).getId();
    }

    private String createHomework(CreateLessonFromUploadRequest request) {
        requireUploadedObject(request, "HOMEWORK");
        Homework homework = new Homework(
                request.objectKey().trim(),
                buildPublicUrl(request.objectKey().trim()),
                request.sizeBytes(),
                request.contentType());
        return this.homeworkRepository.save(homework).getId();
    }

    private void requireUploadedObject(CreateLessonFromUploadRequest request, String type) {
        if (StringUtils.hasText(request.youtubeUrl()) || StringUtils.hasText(request.materialId())) {
            throw new BadRequestException(type + " lessons do not support youtubeUrl or materialId");
        }
        if (!StringUtils.hasText(request.objectKey())) {
            throw new BadRequestException("objectKey is required for " + type + " lessons");
        }
        if (request.sizeBytes() == null || request.sizeBytes() < 1) {
            throw new BadRequestException("sizeBytes is required when objectKey is provided");
        }
    }

    private String buildPublicUrl(String objectKey) {
        var s3 = this.awsProperties.s3();

        if (s3 != null && StringUtils.hasText(s3.publicBaseUrl())) {
            return trimTrailingSlash(s3.publicBaseUrl()) + "/" + objectKey;
        }
        if (s3 != null && StringUtils.hasText(s3.endpoint())) {
            return trimTrailingSlash(s3.endpoint()) + "/" + s3.bucket() + "/" + objectKey;
        }
        return "https://%s.s3.%s.amazonaws.com/%s".formatted(
                s3.bucket(),
                this.awsProperties.region(),
                objectKey);
    }

    private static String trimTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }

    private record MaterialInfo(String objectKey, String url, String contentType, Long sizeBytes) {
    }
}
