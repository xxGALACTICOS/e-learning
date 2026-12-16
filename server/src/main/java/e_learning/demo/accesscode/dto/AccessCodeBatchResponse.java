package e_learning.demo.accesscode.dto;

import java.time.LocalDateTime;
import java.util.List;

public record AccessCodeBatchResponse(
        String batchId,
        String courseId,
        LocalDateTime createdAt,
        List<AccessCodeResponse> codes) {
}
