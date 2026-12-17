package e_learning.demo.auth.otp.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

@Schema(description = "Request to verify an SMS OTP.")
public record VerifyOtpRequest(
    @Schema(example = "01012345678")
    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^01[0125][0-9]{8}$", message = "Phone number must be a valid Egyptian mobile number")
    String phone,

    @Schema(example = "123456")
    @NotBlank(message = "OTP code is required.")
    @Pattern(regexp = "^[0-9]{6}$", message = "OTP code must be exactly 6 digits")
    String code,

    @Schema(description = "OTP purpose (SIGNUP or PASSWORD_RESET)", example = "SIGNUP")
    @NotBlank(message = "Purpose is required.")
    String purpose,

    @Schema(description = "Admin-issued teacher invitation token. Must match the token used when requesting the OTP.")
    String inviteToken
) {}
