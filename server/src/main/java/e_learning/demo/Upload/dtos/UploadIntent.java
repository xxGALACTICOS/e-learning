package e_learning.demo.Upload.dtos;

import java.util.Objects;

import e_learning.demo.Lesson.LessonType;

public record UploadIntent(
        String objectKey,
        String fileName,
        String contentType,
        Long sizeBytes,
        String courseId,
        LessonType type,
        String lessonName,
        String lessonDescription,
        String sectionId,
        Integer position,
        String lessonId) {

    public boolean matches(CreateUploadRequest request) {
        return Objects.equals(fileName, request.fileName())
                && Objects.equals(contentType, request.contentType())
                && Objects.equals(sizeBytes, request.sizeBytes())
                && Objects.equals(courseId, request.courseId())
                && type == request.type()
                && Objects.equals(lessonName, request.lessonName())
                && Objects.equals(lessonDescription, request.lessonDescription())
                && Objects.equals(sectionId, request.sectionId())
                && Objects.equals(position, request.position())
                && Objects.equals(lessonId, request.lessonId());
    }
}
