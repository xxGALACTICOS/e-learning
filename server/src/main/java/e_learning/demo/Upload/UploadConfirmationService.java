package e_learning.demo.Upload;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.Types.Attachment.Attachment;
import e_learning.demo.Lesson.Types.Attachment.AttachmentRepository;
import e_learning.demo.Lesson.Types.Homework.Homework;
import e_learning.demo.Lesson.Types.Homework.HomeworkRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.config.AwsProperties;
import jakarta.persistence.EntityNotFoundException;

@Service
public class UploadConfirmationService {

    private static final Logger log = LoggerFactory.getLogger(UploadConfirmationService.class);

    private final PendingUploadRepository pendingUploadRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final SectionRepository sectionRepository;
    private final TutorialRepository tutorialRepository;
    private final AttachmentRepository attachmentRepository;
    private final HomeworkRepository homeworkRepository;
    private final AwsProperties awsProperties;

    public UploadConfirmationService(
            PendingUploadRepository pendingUploadRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            SectionRepository sectionRepository,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            HomeworkRepository homeworkRepository,
            AwsProperties awsProperties) {
        this.pendingUploadRepository = pendingUploadRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.sectionRepository = sectionRepository;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.homeworkRepository = homeworkRepository;
        this.awsProperties = awsProperties;
    }

    /**
     * Confirms an S3 object upload and materializes the lesson chain:
     * pending upload -> material row -> lesson row linked to course.
     *
     * @return outcome describing what happened (ignored/duplicate/confirmed)
     */
    @Transactional
    public ConfirmationOutcome confirmIfPending(S3ObjectCreatedEvent event) {
        if (event.objectKey() == null || event.objectKey().isBlank()) {
            return ConfirmationOutcome.ignored("missing object key");
        }

        PendingUpload pending = this.pendingUploadRepository.findByObjectKeyForUpdate(event.objectKey()).orElse(null);
        if (pending == null) {
            log.info("Ignoring S3 event for unknown objectKey={}", event.objectKey());
            return ConfirmationOutcome.ignored("no pending upload");
        }
        if (pending.isConfirmed()) {
            log.info("Pending upload already confirmed objectKey={} lessonId={}", event.objectKey(), pending.getLessonId());
            return ConfirmationOutcome.alreadyConfirmed(pending.getId(), pending.getLessonId(), pending.getMaterialId(), UploadProgressService.elapsedMillis(pending));
        }

        Course course = this.courseRepository.findById(pending.getCourseId())
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + pending.getCourseId()));

        String materialId = createMaterial(pending, event);
        Lesson lesson = pending.getTargetLessonId() == null
                ? createLesson(pending, course, materialId)
                : replaceLessonMaterial(pending, course, materialId);

        pending.confirm(materialId, lesson.getId(), event.etag());
        this.pendingUploadRepository.save(pending);
        long elapsedMillis = UploadProgressService.elapsedMillis(pending);

        log.info("Confirmed upload objectKey={} materialId={} lessonId={} courseId={}",
                pending.getObjectKey(), materialId, lesson.getId(), course.getId());

        return ConfirmationOutcome.confirmed(pending.getId(), lesson.getId(), materialId, elapsedMillis);
    }

    private String createMaterial(PendingUpload pending, S3ObjectCreatedEvent event) {
        String url = buildPublicUrl(pending.getObjectKey());
        Long size = event.sizeBytes() != null ? event.sizeBytes() : pending.getSizeBytes();
        String contentType = pending.getContentType();

        return switch (pending.getType()) {
            case TUTORIAL -> this.tutorialRepository
                    .save(new Tutorial(pending.getObjectKey(), url, size, contentType))
                    .getId();
            case ATTACHMENT -> this.attachmentRepository
                    .save(new Attachment(pending.getObjectKey(), url, size, contentType))
                    .getId();
            case HOMEWORK -> this.homeworkRepository
                    .save(new Homework(pending.getObjectKey(), url, size, contentType))
                    .getId();
            case QUIZ -> throw new BadRequestException("Quiz uploads are not supported");
        };
    }

    private Lesson replaceLessonMaterial(PendingUpload pending, Course course, String materialId) {
        Lesson lesson = lessonRepository.findByIdAndCourseId(pending.getTargetLessonId(), course.getId())
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + pending.getTargetLessonId()));
        lesson.setName(pending.getLessonName());
        lesson.setDescription(pending.getLessonDescription());
        lesson.setType(pending.getType());
        lesson.setSection(sectionRepository.findByIdAndCourse_Id(pending.getSectionId(), course.getId())
                .orElseThrow(() -> new EntityNotFoundException("Section not found: " + pending.getSectionId())));
        lesson.setPosition(pending.getPosition());
        lesson.setMaterialId(materialId);
        Lesson saved = lessonRepository.save(lesson);
        saved.setCourseId(course.getId());
        return saved;
    }

    private Lesson createLesson(PendingUpload pending, Course course, String materialId) {
        Lesson lesson = new Lesson(
                pending.getLessonName(),
                pending.getLessonDescription(),
                pending.getType(),
                sectionRepository.findByIdAndCourse_Id(pending.getSectionId(), pending.getCourseId())
                        .orElseThrow(() -> new EntityNotFoundException("Section not found: " + pending.getSectionId())),
                pending.getPosition(),
                materialId,
                course);
        Lesson saved = this.lessonRepository.save(lesson);
        // Course owns the association via lesson.course (mappedBy="course"); no need to mutate the collection.
        saved.setCourseId(course.getId());
        return saved;
    }

    private String buildPublicUrl(String objectKey) {
        var s3 = this.awsProperties.s3();

        if (s3 != null && s3.publicBaseUrl() != null && !s3.publicBaseUrl().isBlank()) {
            return trimTrailingSlash(s3.publicBaseUrl()) + "/" + objectKey;
        }
        if (s3 != null && s3.endpoint() != null && !s3.endpoint().isBlank()) {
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

    public record S3ObjectCreatedEvent(
            String eventId,
            String bucket,
            String objectKey,
            Long sizeBytes,
            String etag) {
    }

    public record ConfirmationOutcome(
            Status status,
            String uploadId,
            String lessonId,
            String materialId,
            long elapsedMillis,
            String reason) {

        public enum Status {
            CONFIRMED,
            ALREADY_CONFIRMED,
            IGNORED
        }

        public static ConfirmationOutcome confirmed(String uploadId, String lessonId, String materialId, long elapsedMillis) {
            return new ConfirmationOutcome(Status.CONFIRMED, uploadId, lessonId, materialId, elapsedMillis, null);
        }

        public static ConfirmationOutcome alreadyConfirmed(String uploadId, String lessonId, String materialId, long elapsedMillis) {
            return new ConfirmationOutcome(Status.ALREADY_CONFIRMED, uploadId, lessonId, materialId, elapsedMillis, null);
        }

        public static ConfirmationOutcome ignored(String reason) {
            return new ConfirmationOutcome(Status.IGNORED, null, null, null, 0, reason);
        }
    }
}
