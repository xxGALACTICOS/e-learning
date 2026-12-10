package e_learning.demo.dashboard;

import e_learning.demo.dashboard.dto.*;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.lessonprogress.LessonProgressService;
import e_learning.demo.lessonprogress.dto.CourseProgressResponse;
import e_learning.demo.Lesson.Types.Quiz.QuizResultService;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResultResponse;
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

    private Double calculateAverageGrade(List<QuizResultResponse> results) {
        if (results.isEmpty()) {
            return null;
        }
        double totalPercentage = 0;
        for (QuizResultResponse result : results) {
            totalPercentage += result.score() * 100.0 / result.totalQuestions();
        }
        return totalPercentage / results.size();
    }
}