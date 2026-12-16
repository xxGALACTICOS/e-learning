package e_learning.demo.Upload.dtos;

import jakarta.validation.constraints.NotBlank;

public record ConfirmUploadRequest(
        @NotBlank String objectKey,
        Long sizeBytes,
        String etag) {
}
