package e_learning.demo.Lesson.Types.Quiz.dto;

import java.util.List;

import e_learning.demo.Lesson.Types.Quiz.Question;

public record QuizMaterialResponse(
        String id,
        String lessonId,
        String courseId,
        String name,
        List<Question> questions) {
}
