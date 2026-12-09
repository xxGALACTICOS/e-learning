package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.LessonType;

public record CreateLessonRequest(
        String name,
        String description,
        LessonType type,
        String sectionName,
        Integer position,
        String materialId,
        String courseId) {
}
