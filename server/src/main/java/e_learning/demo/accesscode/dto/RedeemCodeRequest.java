package e_learning.demo.accesscode.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RedeemCodeRequest {
    @NotBlank(message = "Access code is required.")
    private String code;

    @NotBlank(message = "Course ID is required.")
    private String courseId;
}