package e_learning.demo.lessonprogress.dto;

import e_learning.demo.constants.GradeEnum;

public record InstructorProgressRow(
        Long id,
        Long studentId,
        String studentName,
        GradeEnum studentYear,
        String courseId,
        String courseTitle,
        long totalLessons,
        long completedLessons,
        double completionPercent,
        double averageScore,
        String engagement) {
}
