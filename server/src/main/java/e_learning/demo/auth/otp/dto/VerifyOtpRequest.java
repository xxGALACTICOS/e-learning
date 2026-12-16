package e_learning.demo.auth.otp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record VerifyOtpRequest(
    @NotBlank
    @Pattern(regexp = "^01[0125]\\d{8}$", message = "Enter a valid Egyptian mobile number.")
    String phone,

    @NotBlank
    @Pattern(regexp = "^[0-9]{6}$", message = "The verification code must contain exactly 6 digits.")
    String code,

    @NotBlank
    String purpose
) {
}
