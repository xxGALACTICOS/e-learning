package e_learning.demo.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class AdminEnrollStudentRequest {

    @NotBlank(message = "Course ID is required.")
    private String courseId;
}
