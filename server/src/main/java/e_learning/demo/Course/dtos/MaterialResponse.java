package e_learning.demo.Course.dtos;

import e_learning.demo.Lesson.LessonType;

public record MaterialResponse(
        String fileName,
        String id,
        String objectKey,
        LessonType type,
        String lessonId,
        String courseId) {
}
