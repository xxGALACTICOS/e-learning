package e_learning.demo.auth.otp.dto;

public record OtpVerificationResponse(
    String verificationToken,
    String message
) {
}
