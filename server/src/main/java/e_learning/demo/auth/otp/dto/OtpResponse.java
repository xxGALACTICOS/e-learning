package e_learning.demo.auth.otp.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "OTP send response.")
public record OtpResponse(
    @Schema(example = "Verification code sent successfully.") String message,
    @Schema(example = "600") int expiresInSeconds,
    @Schema(example = "60") int resendAfterSeconds
) {
}
