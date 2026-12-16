package e_learning.demo.homework.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record SubmitHomeworkRequest(
        @Size(max = 10000) String content,
        @Size(max = 2048) String fileUrl,
        @Size(max = 1024) String objectKey,
        @Size(max = 255) String fileName,
        Long fileSize,
        @Size(max = 255) String contentType,
        @Positive Integer maxScore) {
}
