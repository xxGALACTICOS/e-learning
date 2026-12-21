package e_learning.demo.teacher.analytics.dto;

import java.util.List;

public record InstructorProgressDashboardResponse(
        int totalEnrollments,
        int averageCompletion,
        Double averageQuizScore,
        int atRiskCount,
        List<InstructorCourseProgressSummary> courseSummaries,
        List<InstructorStudentProgressRow> students,
        long totalFilteredStudents,
        int page,
        int size,
        int totalPages
) {}
