package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.LessonType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateLessonFromUploadRequest(
        @NotBlank String name,
        @NotBlank String description,
        @NotNull LessonType type,
        @NotBlank String sectionName,
        @NotNull @Positive Integer position,
        @NotBlank String objectKey,
        @Positive Long sizeBytes,
        String contentType) {
}
