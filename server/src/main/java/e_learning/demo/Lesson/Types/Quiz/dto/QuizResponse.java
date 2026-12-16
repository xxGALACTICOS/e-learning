package e_learning.demo.Lesson.Types.Quiz.dto;

import java.util.List;

public record QuizResponse(String lessonId, List<QuestionResponse> questions) {
    public record QuestionResponse(String question, List<String> choices, String imageUrl) {}
}
