package e_learning.demo.teacher.analytics.dto;

public record InstructorCourseProgressSummary(
        String courseId,
        String courseTitle,
        int studentCount,
        long totalLessons,
        int averageCompletion,
        Double averageQuizScore,
        int pendingHomeworks
) {}
