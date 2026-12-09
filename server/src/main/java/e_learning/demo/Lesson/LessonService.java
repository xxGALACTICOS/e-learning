package e_learning.demo.Lesson;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Lesson.Types.Attachment.Attachment;
import e_learning.demo.Lesson.Types.Attachment.AttachmentRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.Lesson.dtos.CreateLessonFromUploadRequest;
import e_learning.demo.Lesson.dtos.CreateLessonRequest;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.config.AwsProperties;
import jakarta.persistence.EntityNotFoundException;

@Service
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final TutorialRepository tutorialRepository;
    private final AttachmentRepository attachmentRepository;
    private final AwsProperties awsProperties;

    public LessonService(
            LessonRepository lessonRepository,
            CourseRepository courseRepository,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            AwsProperties awsProperties) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.awsProperties = awsProperties;
    }

    public Lesson createLesson(CreateLessonRequest request) {
        Course course = this.courseRepository.findById(request.courseId())
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + request.courseId()));

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                request.type(),
                request.sectionName(),
                request.position(),
                request.materialId(),
                course);
        return this.lessonRepository.save(lesson);
    }

    @Transactional
    public Lesson createLessonFromUpload(String courseId, CreateLessonFromUploadRequest request) {
        Course course = this.courseRepository.findById(courseId)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + courseId));

        String materialId = switch (request.type()) {
            case TUTORIAL -> createTutorial(request);
            case ATTACHMENT -> createAttachment(request);
            case QUIZ -> throw new BadRequestException("Quiz lessons are not supported yet");
        };

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                request.type(),
                request.sectionName(),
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

    public List<Lesson> getLessonsByCourse(String courseId) {
        return this.lessonRepository.findByCourseId(courseId);
    }

    public void deleteLesson(String id) {
        if (!this.lessonRepository.existsById(id)) {
            throw new EntityNotFoundException("Lesson not found: " + id);
        }
        this.lessonRepository.deleteById(id);
    }

    private String createTutorial(CreateLessonFromUploadRequest request) {
        Tutorial tutorial = new Tutorial(
                request.objectKey(),
                buildPublicUrl(request.objectKey()),
                request.sizeBytes(),
                request.contentType());
        return this.tutorialRepository.save(tutorial).getId();
    }

    private String createAttachment(CreateLessonFromUploadRequest request) {
        Attachment attachment = new Attachment(
                request.objectKey(),
                buildPublicUrl(request.objectKey()),
                request.sizeBytes(),
                request.contentType());
        return this.attachmentRepository.save(attachment).getId();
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
}
