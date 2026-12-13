package e_learning.demo.auth.otp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record SendOtpRequest(
    @NotBlank
    @Pattern(
        regexp = "^01[0125]\\d{8}$",
        message = "Enter a valid Egyptian mobile number."
    )
    String phone,

    OtpPurpose purpose
) {
}
