package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.LessonType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Schema(description = "Request body for creating a lesson. For TUTORIAL: provide either youtubeUrl, materialId (reuse existing uploaded material), or objectKey+sizeBytes (new uploaded S3 object). For ATTACHMENT/HOMEWORK: provide objectKey+sizeBytes.")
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

        @Schema(description = "S3 object key for a newly uploaded file. Required for ATTACHMENT/HOMEWORK and for TUTORIAL when using upload flow.", example = "courses/abc123/tutorials/uuid-intro.mp4")
        String objectKey,

        @Schema(description = "File size in bytes (required when objectKey is provided for a new upload).", example = "104857600", minimum = "1")
        @Positive Long sizeBytes,

        @Schema(description = "MIME type of the uploaded file.", example = "video/mp4")
        String contentType,

        @Schema(description = "YouTube video URL (TUTORIAL only).", example = "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        String youtubeUrl,

        @Schema(description = "Existing material ID to reuse (TUTORIAL only, avoids re-upload).", example = "9f8e7d6c-5b4a-3210-fedc-ba0987654321")
        String materialId,

        @Schema(description = "External URL for link-based lessons (video/article).", example = "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        String externalUrl,

        @Schema(description = "Article/lesson text content or homework metadata JSON.", example = "Lesson notes...")
        String content,

        @Schema(description = "Whether the lesson is visible to students.", example = "true")
        Boolean published) {
}
