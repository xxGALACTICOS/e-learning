package e_learning.demo.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import e_learning.demo.constants.SubjectEnum;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateTeacherRequest {

    @NotBlank(message = "First name is required.")
    @Size(max = 100)
    private String firstName;

    @NotBlank(message = "Last name is required.")
    @Size(max = 100)
    private String lastName;

    @NotBlank(message = "Phone number is required.")
    @Pattern(
            regexp = "^01[0125]\\d{8}$",
            message = "Phone number must be a valid Egyptian mobile number (11 digits)."
    )
    private String phone;

    @NotBlank(message = "Password is required.")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters.")
    private String password;

    @NotBlank(message = "Confirm password is required.")
    private String confirmPassword;

    @NotNull(message = "Subject is required.")
    private SubjectEnum subject;
}
