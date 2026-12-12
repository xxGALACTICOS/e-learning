package e_learning.demo.Lesson.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Presigned S3 access response for watching/downloading a lesson material.")
public record LessonWatchResponse(
        @Schema(description = "Lesson ID.", example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
        String lessonId,
        @Schema(description = "Material ID linked to the lesson.", example = "9f8e7d6c-5b4a-3210-fedc-ba0987654321")
        String materialId,
        @Schema(description = "S3 object key for the material.", example = "courses/c254.../tutorials/uuid-intro.mp4")
        String objectKey,
        @Schema(description = "Temporary presigned S3 GET URL. Use this URL directly to stream/download the file.", example = "https://amzn-s3-elearning.s3.eu-north-1.amazonaws.com/...?X-Amz-Signature=...")
        String url,
        @Schema(description = "Material MIME type (when known).", example = "video/mp4")
        String contentType,
        @Schema(description = "Material size in bytes (when known).", example = "104857600")
        Long sizeBytes,
        @Schema(description = "URL expiry in seconds.", example = "900")
        long expiresInSeconds) {
}
