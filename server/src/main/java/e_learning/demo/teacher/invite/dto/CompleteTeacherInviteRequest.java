package e_learning.demo.teacher.invite.dto;

import e_learning.demo.constants.SubjectEnum;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CompleteTeacherInviteRequest {

    @NotBlank(message = "First name is required.")
    @Size(max = 100)
    private String firstName;

    @NotBlank(message = "Last name is required.")
    @Size(max = 100)
    private String lastName;

    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^01[0125]\\d{8}$", message = "Phone number must be a valid Egyptian mobile number (11 digits).")
    private String phone;

    @Email(message = "Email must be valid.")
    @Size(max = 255)
    private String email;

    @NotBlank(message = "Password is required.")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters.")
    @Schema(example = "StrongPass123")
    private String password;

    @NotNull(message = "Subject is required.")
    private SubjectEnum subject;

    @Size(max = 120)
    private String specialization;

    @Size(max = 1000)
    private String bio;
}
