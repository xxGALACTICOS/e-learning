package e_learning.demo.dashboard;

import e_learning.demo.dashboard.dto.*;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.lessonprogress.LessonProgressService;
import e_learning.demo.lessonprogress.dto.CourseProgressResponse;
import e_learning.demo.Lesson.Types.Quiz.QuizResult;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.Lesson.Types.Quiz.QuizResultService;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResultResponse;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.ArrayList;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final EnrollmentService enrollmentService;
    private final LessonProgressService progressService;
    private final QuizResultService quizResultService;
    private final QuizResultRepository quizResultRepository;
    private final StudentService studentService;

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(String phone) {
        List<EnrollmentResponse> enrollments = enrollmentService.getMyEnrollments(phone);
        List<CourseSummaryResponse> courses = new ArrayList<>();
        long totalLessons = 0;
        long completedLessons = 0;
        long completedQuizzes = 0;

        for (EnrollmentResponse enrollment : enrollments) {
            String courseId = enrollment.getCourseId();
            CourseProgressResponse progress = progressService.getCourseProgress(phone, courseId);
            List<QuizResultResponse> results = quizResultService.getCourseResults(phone, courseId);
            Double averageGrade = calculateAverageGrade(results);

            totalLessons += progress.getTotalLessons();
            completedLessons += progress.getCompletedLessons();
            completedQuizzes += results.size();

            courses.add(new CourseSummaryResponse(
                    courseId, enrollment.getCourseName(), enrollment.getCoverImage(),
                    progress.getTotalLessons(), progress.getCompletedLessons(),
                    progress.getPercentage(), results.size(), averageGrade));
        }

        double overallProgress = totalLessons == 0 ? 0 : completedLessons * 100.0 / totalLessons;
        return new DashboardResponse(enrollments.size(), overallProgress, completedQuizzes, courses);
    }

    @Transactional(readOnly = true)
    public List<StudentQuizResultResponse> getMyQuizResults(String phone) {
        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
        return quizResultRepository.findAllDetailedByStudentId(student.getId())
                .stream()
                .map(this::toQuizResultResponse)
                .toList();
    }

    private StudentQuizResultResponse toQuizResultResponse(QuizResult result) {
        int score = result.getScore() == null ? 0 : result.getScore();
        int total = result.getTotalQuestions() == null ? 0 : result.getTotalQuestions();
        double percentage = total > 0 ? (score * 100.0 / total) : 0.0;
        return new StudentQuizResultResponse(
                result.getId(),
                result.getLesson().getCourse().getId(),
                result.getLesson().getCourse().getName(),
                result.getLesson().getId(),
                result.getLesson().getName(),
                score,
                total,
                percentage,
                result.getSubmittedAt());
    }

    private Double calculateAverageGrade(List<QuizResultResponse> results) {
        if (results.isEmpty()) {
            return null;
        }
        double totalPercentage = 0;
        int counted = 0;
        for (QuizResultResponse result : results) {
            if (result.totalQuestions() != null && result.totalQuestions() > 0) {
                totalPercentage += result.score() * 100.0 / result.totalQuestions();
                counted++;
            }
        }
        return counted == 0 ? null : totalPercentage / counted;
    }
}