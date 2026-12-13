package e_learning.demo.auth.otp.dto;

public record OtpResponse(
    String message,
    int expiresInSeconds,
    int resendAfterSeconds
) {
}
