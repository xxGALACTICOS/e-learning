package e_learning.demo.teacher.analytics.dto;

import e_learning.demo.constants.GradeEnum;
import e_learning.demo.teacher.analytics.InstructorEngagementLevel;
import java.time.LocalDateTime;

public record InstructorStudentProgressRow(
        String id,
        Long studentId,
        String studentName,
        String studentPhone,
        GradeEnum studentYear,
        String courseId,
        String courseTitle,
        LocalDateTime enrolledAt,
        long completedLessons,
        long totalLessons,
        int completionPercent,
        int quizAttempts,
        Double averageQuizScore,
        int homeworkSubmittedCount,
        int homeworkGradedCount,
        int homeworkPendingCount,
        LocalDateTime lastActivityAt,
        InstructorEngagementLevel engagement
) {}
