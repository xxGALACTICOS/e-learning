package e_learning.demo.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateEnrollmentRequest {
    @NotNull(message = "Student is required.")
    private Long studentId;

    @NotBlank(message = "Course is required.")
    private String courseId;
}
