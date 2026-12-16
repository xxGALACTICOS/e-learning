package e_learning.demo.accesscode.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateAccessCodesRequest(
        @NotBlank(message = "Course ID is required.")
        String courseId,

        @NotNull(message = "Count is required.")
        @Min(value = 1, message = "Count must be at least 1.")
        @Max(value = 1000, message = "Count must be at most 1000.")
        Integer count) {
}
