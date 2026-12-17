package e_learning.demo.homeworksubmission.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record GradeHomeworkSubmissionRequest(
        @NotNull(message = "score is required")
        @Min(value = 0, message = "score must be >= 0")
        Integer score,

        @Min(value = 1, message = "maxScore must be >= 1")
        @Max(value = 1000, message = "maxScore must be <= 1000")
        Integer maxScore,

        @Size(max = 2000, message = "feedback must be at most 2000 characters")
        String feedback
) {}
