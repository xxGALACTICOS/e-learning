package e_learning.demo.e2e_tests;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.Lesson.dtos.LessonWatchResponse;
import e_learning.demo.Upload.UploadConfirmationService;
import e_learning.demo.Upload.UploadConfirmationService.S3ObjectCreatedEvent;
import e_learning.demo.Upload.UploadService;
import e_learning.demo.Upload.dtos.CreateUploadRequest;
import e_learning.demo.Upload.dtos.UploadResponse;
import e_learning.demo.Webhook.dtos.WebhookResponse;
import e_learning.demo.constants.GradeEnum;

@Service
public class E2eTestService {

    private final CourseRepository courseRepository;
    private final UploadService uploadService;
    private final LessonService lessonService;
    private final UploadConfirmationService uploadConfirmationService;

    public E2eTestService(
            CourseRepository courseRepository,
            UploadService uploadService,
            LessonService lessonService,
            UploadConfirmationService uploadConfirmationService) {
        this.courseRepository = courseRepository;
        this.uploadService = uploadService;
        this.lessonService = lessonService;
        this.uploadConfirmationService = uploadConfirmationService;
    }

    @Transactional
    public Course ensureMockCourse() {
        return this.courseRepository.findAllByDeletedAtIsNull().stream().findFirst().orElseGet(() -> this.courseRepository.save(
                new Course(
                        "E2E Mock Course",
                        "Auto-created for e2e upload/watch test",
                        GradeEnum.SEC_1,
                        0,
                        null)));
    }

    @Transactional
    public Course createMockCourse(CreateCourseRequest request) {
        String name = (request != null && request.name() != null && !request.name().isBlank())
                ? request.name()
                : "E2E Mock Course";
        String description = (request != null && request.description() != null) ? request.description() : "Auto-created for e2e upload/watch test";
        GradeEnum grade = (request != null && request.grade() != null) ? request.grade() : GradeEnum.SEC_1;
        Integer price = (request != null && request.price() != null) ? request.price() : 0;
        String cover = (request != null) ? request.coverImage() : null;
        return this.courseRepository.save(new Course(name, description, grade, price, cover));
    }

    public UploadResponse createUpload(String idempotencyKey, CreateUploadRequest request) {
        return this.uploadService.createUpload(idempotencyKey, request);
    }

    @Transactional(readOnly = true)
    public List<Lesson> getLessons(String courseId) {
        return this.lessonService.getLessonsByCourse(courseId);
    }

    @Transactional(readOnly = true)
    public LessonDetailResponse getLesson(String courseId, String lessonId) {
        return this.lessonService.getLessonDetails(courseId, lessonId);
    }

    @Transactional(readOnly = true)
    public LessonWatchResponse watch(String courseId, String lessonId) {
        // No-enrollment test watch: resolve lesson+material and presign directly.
        Lesson lesson = this.lessonService.getLessonByCourse(courseId, lessonId);
        // reuse LessonService logic by calling internal detail+presign through a small duplication avoided;
        // simplest: call watch-like path via service helper by exposing no-auth method.
        return this.lessonService.getLessonWatchForTest(courseId, lessonId);
    }

    @Transactional
    public WebhookResponse confirmUpload(String objectKey, Long sizeBytes, String etag) {
        var outcome = this.uploadConfirmationService.confirmIfPending(
                new S3ObjectCreatedEvent("e2e-" + System.currentTimeMillis(), "local-bucket", objectKey, sizeBytes, etag));
        return switch (outcome.status()) {
            case CONFIRMED -> WebhookResponse.confirmed("e2e", false, outcome.lessonId(), outcome.materialId());
            case ALREADY_CONFIRMED -> WebhookResponse.confirmed("e2e", true, outcome.lessonId(), outcome.materialId());
            case IGNORED -> WebhookResponse.ignored("e2e");
        };
    }
}
