package e_learning.demo.Lesson.Types.Quiz.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
public class SubmitQuizRequest {
    @NotEmpty(message = "Answers are required.")
    private List<@NotBlank String> answers;
}
