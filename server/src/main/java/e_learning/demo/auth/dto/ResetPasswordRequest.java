package e_learning.demo.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Schema(description = "Password reset payload (requires verified OTP ticket).")
public record ResetPasswordRequest(
    @Schema(example = "01012345678")
    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^01[0125][0-9]{8}$", message = "Phone number must be a valid Egyptian mobile number")
    String phone,

    @Schema(example = "N3wP@ssw0rd")
    @NotBlank(message = "New password is required.")
    @Size(min = 8, max = 72, message = "New password must be between 8 and 72 characters")
    String newPassword,

    @Schema(description = "Single-use verification ticket from /api/auth/otp/verify (purpose PASSWORD_RESET)")
    @NotBlank(message = "Verification token is required.")
    String verificationToken
) {}
