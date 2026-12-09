package e_learning.demo.Lesson.Types.Quiz;

import java.util.List;

public record Question(
                String question,
                List<String> choices,
                String correctAnswer) {
}
