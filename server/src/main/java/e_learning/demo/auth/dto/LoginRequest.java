package e_learning.demo.auth.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginRequest {

    @NotBlank(message = "Phone number is required.")
    @Pattern(
        regexp = "^01[0125]\\d{8}$",
        message = "Phone number must be a valid Egyptian mobile number (11 digits)."
    )
    private String phone;

    @NotBlank(message = "Password is required.")
    private String password;
}
