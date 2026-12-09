package e_learning.demo.Upload.dtos;

import java.util.Objects;

import e_learning.demo.Lesson.LessonType;

public record UploadIntent(
        String objectKey,
        String fileName,
        String contentType,
        Long sizeBytes,
        String courseId,
        LessonType type) {

    public boolean matches(CreateUploadRequest request) {
        return Objects.equals(fileName, request.fileName())
                && Objects.equals(contentType, request.contentType())
                && Objects.equals(sizeBytes, request.sizeBytes())
                && Objects.equals(courseId, request.courseId())
                && type == request.type();
    }
}
