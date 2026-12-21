package e_learning.demo.Upload.dtos;

import e_learning.demo.Lesson.LessonType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Schema(description = "Request to create a presigned S3 upload intent for a lesson material.")
public record CreateUploadRequest(
        @Schema(example = "intro.mp4") @NotBlank String fileName,
        @Schema(example = "video/mp4") @NotBlank String contentType,
        @Schema(example = "104857600") @Positive Long sizeBytes,
        @Schema(description = "Target course ID") @NotBlank String courseId,
        @Schema(description = "Lesson type (QUIZ not supported for upload)", example = "TUTORIAL") @NotNull LessonType type,
        @Schema(example = "Introduction to Algebra") @NotBlank String lessonName,
        @Schema(example = "Covers variables and basic equations.") @NotBlank String lessonDescription,
        @Schema(description = "Section ID") @NotBlank String sectionId,
        @Schema(example = "1") @NotNull @Positive Integer position,
        @Schema(description = "Existing lesson ID when replacing its material.") String lessonId) {
}
