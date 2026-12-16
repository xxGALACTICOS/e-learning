package e_learning.demo.homework;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.config.AwsProperties;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.homework.dto.GradeHomeworkRequest;
import e_learning.demo.homework.dto.HomeworkSubmissionResponse;
import e_learning.demo.homework.dto.SubmitHomeworkRequest;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class HomeworkService {
    private final HomeworkSubmissionRepository submissionRepository;
    private final LessonService lessonService;
    private final EnrollmentService enrollmentService;
    private final StudentService studentService;
    private final AwsProperties awsProperties;

    @Transactional
    public HomeworkSubmissionResponse submit(String phone, String lessonId, SubmitHomeworkRequest request) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        if (lesson.getType() != LessonType.HOMEWORK) {
            throw new BadRequestException("Lesson is not a homework assignment.");
        }
        boolean hasContent = request.content() != null && StringUtils.hasText(request.content());
        boolean hasObjectKey = request.objectKey() != null && StringUtils.hasText(request.objectKey());
        boolean hasFile = (request.fileUrl() != null && StringUtils.hasText(request.fileUrl())) || hasObjectKey;
        if (!hasContent && !hasFile) {
            throw new BadRequestException("Provide homework content or an uploaded file.");
        }

        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));

        HomeworkSubmission submission = submissionRepository
                .findByStudent_IdAndLesson_Id(student.getId(), lessonId)
                .orElseGet(() -> {
                    HomeworkSubmission created = new HomeworkSubmission();
                    created.setStudent(student);
                    created.setLesson(lesson);
                    return created;
                });
        if (submission.getStatus() == HomeworkSubmissionStatus.GRADED) {
            throw new ConflictException("This homework has already been graded.");
        }

        submission.setContent(hasContent ? request.content().trim() : null);
        if (hasObjectKey) {
            String objectKey = request.objectKey().trim();
            submission.setObjectKey(objectKey);
            submission.setFileUrl(buildPublicUrl(objectKey));
        } else {
            submission.setObjectKey(null);
            submission.setFileUrl(hasFile ? request.fileUrl().trim() : null);
        }
        submission.setFileName(StringUtils.hasText(request.fileName()) ? request.fileName().trim() : null);
        submission.setFileSize(request.fileSize());
        submission.setContentType(StringUtils.hasText(request.contentType()) ? request.contentType().trim() : null);
        if (request.maxScore() != null) {
            submission.setMaxScore(request.maxScore());
        } else if (submission.getMaxScore() == null) {
            submission.setMaxScore(20);
        }
        submission.setStatus(HomeworkSubmissionStatus.PENDING);

        return HomeworkSubmissionResponse.from(submissionRepository.saveAndFlush(submission));
    }

    @Transactional(readOnly = true)
    public HomeworkSubmissionResponse getMySubmission(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
        return submissionRepository.findByStudent_IdAndLesson_Id(student.getId(), lessonId)
                .map(HomeworkSubmissionResponse::from)
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmissionResponse> listMySubmissions(String phone) {
        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
        return submissionRepository.findAllByStudent_Id(student.getId()).stream()
                .filter(submission -> enrollmentService.isEnrolled(
                        student.getId(), submission.getLesson().getCourseId()))
                .map(HomeworkSubmissionResponse::from).toList();
    }

    @Transactional
    public void deleteMySubmission(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
        HomeworkSubmission submission = submissionRepository
                .findByStudent_IdAndLesson_Id(student.getId(), lessonId)
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
        if (submission.getStatus() == HomeworkSubmissionStatus.GRADED) {
            throw new ConflictException("Graded homework cannot be removed.");
        }
        submissionRepository.delete(submission);
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmissionResponse> listCourseSubmissions(String courseId) {
        return submissionRepository.findAllByLesson_Course_IdOrderBySubmittedAtDesc(courseId).stream()
                .map(HomeworkSubmissionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmissionResponse> listAllSubmissions() {
        return submissionRepository.findAllByOrderBySubmittedAtDesc().stream()
                .map(HomeworkSubmissionResponse::from).toList();
    }

    @Transactional
    public HomeworkSubmissionResponse grade(Long submissionId, GradeHomeworkRequest request) {
        HomeworkSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
        int maxScore = submission.getMaxScore() != null ? submission.getMaxScore() : 20;
        if (request.score() > maxScore) {
            throw new BadRequestException("Score must be between 0 and " + maxScore + ".");
        }
        submission.setScore(request.score());
        submission.setFeedback(request.feedback() != null ? request.feedback().trim() : null);
        submission.setStatus(HomeworkSubmissionStatus.GRADED);
        submission.setGradedAt(LocalDateTime.now());
        return HomeworkSubmissionResponse.from(submissionRepository.saveAndFlush(submission));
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
}
