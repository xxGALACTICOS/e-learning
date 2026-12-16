package e_learning.demo.Lesson.Types.Quiz.dto;

import java.util.List;

import jakarta.validation.Valid;

public record UpdateQuizRequest(
        String name,
        String description,
        String sectionName,
        Integer position,
        Boolean published,
        @Valid List<CreateQuizRequest.QuestionRequest> questions) {
}
