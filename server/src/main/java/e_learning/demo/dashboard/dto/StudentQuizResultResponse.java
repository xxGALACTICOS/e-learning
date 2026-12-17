package e_learning.demo.dashboard.dto;

import java.time.LocalDateTime;

public record StudentQuizResultResponse(
        Long id,
        String courseId,
        String courseName,
        String lessonId,
        String lessonName,
        Integer score,
        Integer totalQuestions,
        double percentage,
        LocalDateTime submittedAt
) {}
