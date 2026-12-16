package e_learning.demo.auth.dto;

import e_learning.demo.constants.GradeEnum;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Schema(description = "Student registration payload (requires verified OTP ticket).")
public class RegisterRequest {

    @NotBlank(message = "First name is required.")
    @Schema(example = "Ahmed")
    private String firstName;

    @NotBlank(message = "Last name is required.")
    @Schema(example = "Hassan")
    private String lastName;

    @NotBlank(message = "Phone number is required.")
    @Pattern(
        regexp = "^01[0125]\\d{8}$",
        message = "Please provide a valid Egyptian phone number."
    )
    @Schema(example = "01012345678")
    private String phone;

    @NotBlank(message = "Password is required.")
    @Pattern(
        regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$",
        message = "Password must be 8-72 characters and include a letter and a number."
    )
    @Schema(example = "P@ssw0rd123")
    private String password;

    @NotNull(message = "Year is required.")
    @Schema(description = "Student grade/year", example = "SEC_1")
    private GradeEnum year;

    @NotBlank(message = "Phone verification is required.")
    @Schema(description = "Single-use verification ticket from /api/auth/otp/verify (purpose SIGNUP)")
    private String verificationToken;
}
