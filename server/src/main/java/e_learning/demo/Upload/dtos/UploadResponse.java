package e_learning.demo.Upload.dtos;

import java.util.Map;

public record UploadResponse(
        String presignedUrl,
        String objectKey,
        String method,
        long expiresInSeconds,
        Map<String, String> requiredHeaders,
        boolean replayed) {
}
