package e_learning.demo.Lesson.Types.Quiz.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public record UpdateQuizRequest(@NotEmpty @Valid List<CreateQuizRequest.QuestionRequest> questions) {
}
