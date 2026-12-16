package e_learning.demo.auth.otp.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "OTP verification response containing a single-use verification ticket.")
public record OtpVerificationResponse(
    @Schema(description = "Single-use ticket to pass to register/reset-password") String verificationToken,
    @Schema(example = "Phone number verified successfully.") String message
) {
}
