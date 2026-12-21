package e_learning.demo.auth.otp.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

@Schema(description = "Request to send an SMS OTP.")
public record SendOtpRequest(
    @Schema(example = "01012345678")
    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^01[0125][0-9]{8}$", message = "Phone number must be a valid Egyptian mobile number")
    String phone,

    @Schema(description = "OTP purpose", example = "SIGNUP")
    @NotNull(message = "Purpose is required.")
    OtpPurpose purpose,

    @Schema(description = "Admin-issued teacher invitation token. Required for teacher signup OTP.")
    String inviteToken
) {}
