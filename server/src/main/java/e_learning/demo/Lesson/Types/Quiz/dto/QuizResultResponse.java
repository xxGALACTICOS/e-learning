package e_learning.demo.Lesson.Types.Quiz.dto;

import java.time.LocalDateTime;

public record QuizResultResponse(Long id, String lessonId, Integer score,
                                 Integer totalQuestions, LocalDateTime submittedAt) {}
