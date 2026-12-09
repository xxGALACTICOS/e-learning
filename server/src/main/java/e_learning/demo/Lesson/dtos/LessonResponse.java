package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonType;

public record LessonResponse(
        String id,
        String name,
        String description,
        LessonType type,
        String sectionName,
        Integer position,
        String materialId,
        String courseId) {

    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(
                lesson.getId(),
                lesson.getName(),
                lesson.getDescription(),
                lesson.getType(),
                lesson.getSectionName(),
                lesson.getPosition(),
                lesson.getMaterialId(),
                lesson.getCourseId());
    }
}
