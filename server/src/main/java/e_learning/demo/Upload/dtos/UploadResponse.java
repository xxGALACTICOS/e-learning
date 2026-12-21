package e_learning.demo.Upload.dtos;

import java.util.Map;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Presigned upload intent response. PUT the file to presignedUrl with requiredHeaders.")
public record UploadResponse(
        @Schema(description = "Opaque upload id used to subscribe to the SSE progress stream") String uploadId,
        @Schema(description = "Presigned S3 PUT URL") String presignedUrl,
        @Schema(description = "S3 object key to reference when creating the lesson / confirming") String objectKey,
        @Schema(example = "PUT") String method,
        @Schema(example = "900") long expiresInSeconds,
        @Schema(description = "Headers to include in the PUT request") Map<String, String> requiredHeaders,
        @Schema(description = "True if this is an idempotent replay") boolean replayed) {
}
