package e_learning.demo.Lesson.Types.Quiz.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** Creates a quiz lesson inside an existing course section. */
public record CreateQuizRequest(
        @NotBlank String name,
        @NotBlank String description,
        @NotBlank String sectionId,
        @NotNull @Positive Integer position,
        @NotEmpty @Valid List<QuestionRequest> questions) {

    public record QuestionRequest(
            @NotBlank String question,
            @NotEmpty List<@NotBlank String> choices,
            @NotBlank String correctAnswer,
            String imageObjectKey) {
    }
}
