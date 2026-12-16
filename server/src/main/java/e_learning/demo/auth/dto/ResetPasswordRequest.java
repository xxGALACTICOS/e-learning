package e_learning.demo.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
    @NotBlank
    @Pattern(regexp = "^01[0125]\\d{8}$", message = "Enter a valid Egyptian mobile number.")
    String phone,

    @NotBlank
    @Size(min = 8, message = "Password must be at least 8 characters long.")
    String newPassword,

    @NotBlank
    String verificationToken
) {
}
