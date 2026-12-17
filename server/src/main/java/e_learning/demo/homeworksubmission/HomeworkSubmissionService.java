package e_learning.demo.homeworksubmission;

import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.homeworksubmission.dto.GradeHomeworkSubmissionRequest;
import e_learning.demo.homeworksubmission.dto.HomeworkSubmissionResponse;
import e_learning.demo.lessonprogress.LessonProgressService;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.user.Role;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class HomeworkSubmissionService {

    private final HomeworkSubmissionRepository submissionRepository;
    private final HomeworkStorageService storageService;
    private final LessonService lessonService;
    private final StudentService studentService;
    private final EnrollmentService enrollmentService;
    private final LessonProgressService lessonProgressService;
    private final CourseAuthorizationService courseAuthorizationService;

    @Transactional(readOnly = true)
    public List<HomeworkSubmissionResponse> getMySubmissions(String phone) {
        Student student = getStudent(phone);
        return submissionRepository.findDetailedByStudentId(student.getId())
                .stream()
                .map(HomeworkSubmissionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public HomeworkSubmissionResponse getMySubmission(String phone, String lessonId) {
        Lesson lesson = requireEnrolledHomeworkLesson(phone, lessonId);
        Student student = getStudent(phone);
        HomeworkSubmission submission = submissionRepository
                .findDetailedByStudentIdAndLessonId(student.getId(), lesson.getId())
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
        return HomeworkSubmissionResponse.from(submission);
    }

    @Transactional
    public HomeworkSubmissionResponse submitHomework(String phone, String lessonId, MultipartFile file) {
        Lesson lesson = requireEnrolledHomeworkLesson(phone, lessonId);
        Student student = getStudent(phone);

        HomeworkSubmission existing = submissionRepository
                .findDetailedByStudentIdAndLessonId(student.getId(), lesson.getId())
                .orElse(null);

        if (existing != null && existing.getStatus() == HomeworkSubmissionStatus.GRADED) {
            throw new ConflictException("This homework has already been graded and cannot be replaced.");
        }

        HomeworkStorageService.StoredHomeworkFile stored = storageService.store(
                lesson.getCourseId(), lesson.getId(), student.getId(), file);

        String oldStorageKey = existing != null ? existing.getStorageKey() : null;
        HomeworkSubmission target = existing != null ? existing : new HomeworkSubmission();
        target.setStudent(student);
        target.setLesson(lesson);
        target.setCourse(lesson.getCourse());
        target.setFileName(stored.fileName());
        target.setContentType(stored.contentType());
        target.setSizeBytes(stored.sizeBytes());
        target.setStorageKey(stored.storageKey());
        target.setStatus(HomeworkSubmissionStatus.SUBMITTED);
        if (target.getMaxScore() == null) {
            target.setMaxScore(20);
        }

        HomeworkSubmission saved = submissionRepository.saveAndFlush(target);
        if (oldStorageKey != null && !oldStorageKey.equals(stored.storageKey())) {
            storageService.deleteQuietly(oldStorageKey);
        }

        lessonProgressService.completeLesson(phone, lesson.getId());

        HomeworkSubmission detailed = submissionRepository.findDetailedById(saved.getId()).orElse(saved);
        return HomeworkSubmissionResponse.from(detailed);
    }

    @Transactional
    public void deleteMySubmission(String phone, String lessonId) {
        Lesson lesson = requireEnrolledHomeworkLesson(phone, lessonId);
        Student student = getStudent(phone);
        HomeworkSubmission submission = submissionRepository
                .findDetailedByStudentIdAndLessonId(student.getId(), lesson.getId())
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
        if (submission.getStatus() == HomeworkSubmissionStatus.GRADED) {
            throw new ConflictException("Graded homework submissions cannot be removed.");
        }
        String storageKey = submission.getStorageKey();
        submissionRepository.delete(submission);
        submissionRepository.flush();
        storageService.deleteQuietly(storageKey);
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmissionResponse> listSubmissionsForStaff(
            AuthenticatedUser actor,
            String courseId,
            HomeworkSubmissionStatus status) {
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        String normalizedCourseId = StringUtils.hasText(courseId) ? courseId.trim() : null;

        if (normalizedCourseId != null) {
            courseAuthorizationService.requireCanManageCourse(actor, normalizedCourseId);
        }

        List<HomeworkSubmission> rows;
        if (actor.role() == Role.ADMIN) {
            rows = submissionRepository.findDetailedForAdmin(normalizedCourseId, status);
        } else {
            Teacher teacher = courseAuthorizationService.resolveApprovedTeacher(actor.id());
            rows = submissionRepository.findDetailedForTeacher(teacher.getId(), normalizedCourseId, status);
        }
        return rows.stream().map(HomeworkSubmissionResponse::from).toList();
    }

    @Transactional
    public HomeworkSubmissionResponse gradeSubmission(
            AuthenticatedUser actor,
            Long submissionId,
            GradeHomeworkSubmissionRequest request) {
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        HomeworkSubmission submission = submissionRepository.findDetailedById(submissionId)
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));
        courseAuthorizationService.requireCanManageCourse(actor, submission.getCourse().getId());

        int maxScore = request.maxScore() != null ? request.maxScore() : submission.getMaxScore();
        if (request.score() > maxScore) {
            throw new BadRequestException("Score cannot exceed maxScore (" + maxScore + ").");
        }

        submission.setScore(request.score());
        submission.setMaxScore(maxScore);
        submission.setFeedback(request.feedback() == null ? "" : request.feedback().trim());
        submission.setStatus(HomeworkSubmissionStatus.GRADED);
        submission.setGradedByUserId(actor.id());
        submission.setGradedAt(LocalDateTime.now());

        HomeworkSubmission saved = submissionRepository.saveAndFlush(submission);
        return HomeworkSubmissionResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public SubmissionDownload downloadSubmissionFile(AuthenticatedUser actor, Long submissionId) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        HomeworkSubmission submission = submissionRepository.findDetailedById(submissionId)
                .orElseThrow(() -> new EntityNotFoundException("Homework submission not found."));

        if (actor.role() == Role.STUDENT) {
            Student student = getStudent(actor.phone());
            if (!submission.getStudent().getId().equals(student.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access another student's homework.");
            }
        } else {
            courseAuthorizationService.requireCanManageCourse(actor, submission.getCourse().getId());
        }

        Resource resource = storageService.loadAsResource(submission.getStorageKey());
        return new SubmissionDownload(resource, submission.getFileName(), submission.getContentType());
    }

    private Lesson requireEnrolledHomeworkLesson(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        if (lesson.getType() != LessonType.HOMEWORK) {
            throw new BadRequestException("Lesson is not a homework assignment.");
        }
        return lesson;
    }

    private Student getStudent(String phone) {
        return studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found."));
    }

    public record SubmissionDownload(Resource resource, String fileName, String contentType) {}
}
