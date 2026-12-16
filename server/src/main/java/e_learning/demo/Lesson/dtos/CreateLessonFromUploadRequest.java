package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.LessonType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Schema(description = "Request body for creating a lesson from an already-uploaded S3 object. The upload must be completed (and normally confirmed by the S3 webhook) before/around lesson creation in the production flow.")
public record CreateLessonFromUploadRequest(
        @Schema(description = "Lesson title.", example = "Introduction to Algebra", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String name,

        @Schema(description = "Lesson description.", example = "Covers variables and basic equations.", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String description,

        @Schema(description = "Lesson/material type. QUIZ is not supported by this endpoint.", example = "TUTORIAL", requiredMode = Schema.RequiredMode.REQUIRED, allowableValues = {"TUTORIAL", "ATTACHMENT", "HOMEWORK"})
        @NotNull LessonType type,

        @Schema(description = "Section/module name used to group lessons in the course UI.", example = "Week 1", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String sectionName,

        @Schema(description = "Lesson position/order within the course (1-based recommended). Must be unique per course+name+position.", example = "1", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Positive Integer position,

        @Schema(description = "S3 object key returned by the upload-intent endpoint. This is used to locate the uploaded file.", example = "courses/abc123/tutorials/uuid-intro.mp4", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String objectKey,

        @Schema(description = "File size in bytes.", example = "104857600", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
        @Positive Long sizeBytes,

        @Schema(description = "MIME type of the uploaded file.", example = "video/mp4", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String contentType) {
}
