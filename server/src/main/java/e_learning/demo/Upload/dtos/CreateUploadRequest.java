package e_learning.demo.Upload.dtos;

import e_learning.demo.Lesson.LessonType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateUploadRequest(
        @NotBlank String fileName,
        @NotBlank String contentType,
        @Positive Long sizeBytes,
        @NotBlank String courseId,
        @NotNull LessonType type,
        @NotBlank String lessonName,
        @NotBlank String lessonDescription,
        @NotBlank String sectionName,
        @NotNull @Positive Integer position) {
}
