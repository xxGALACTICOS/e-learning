package e_learning.demo.homework.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record GradeHomeworkRequest(
        @NotNull @Min(0) Integer score,
        @Size(max = 5000) String feedback) {
}
