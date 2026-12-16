package e_learning.demo.Lesson.Types.Quiz;

import java.util.List;

/**
 * Quiz question. `imageObjectKey` is optional and points to an S3 object (uploaded image).
 */
public record Question(
        String question,
        List<String> choices,
        String correctAnswer,
        String imageObjectKey) {

    public Question(String question, List<String> choices, String correctAnswer) {
        this(question, choices, correctAnswer, null);
    }
}
