package e_learning.demo.auth.dto;

import e_learning.demo.constants.GradeEnum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterRequest {

    @NotBlank(message = "First name is required.")
    private String firstName;

    @NotBlank(message = "Last name is required.")
    private String lastName;

    @NotBlank(message = "Phone number is required.")
    @Pattern(
        regexp = "^01[0125]\\d{8}$",
        message = "Phone number must be a valid Egyptian mobile number (11 digits)."
    )
    private String phone;

    @NotNull(message = "Academic year is required.")
    private GradeEnum year;

    @NotBlank(message = "Password is required.")
    @Size(min = 8, message = "Password must be at least 8 characters long.")
    private String password;

    @NotBlank(message = "Phone verification is required.")
    private String verificationToken;
}
