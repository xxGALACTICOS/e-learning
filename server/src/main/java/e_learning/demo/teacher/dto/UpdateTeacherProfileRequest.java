package e_learning.demo.teacher.dto;

import e_learning.demo.constants.SubjectEnum;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateTeacherProfileRequest {
    @Size(max = 100)
    private String firstName;

    @Size(max = 100)
    private String lastName;

    @Pattern(regexp = "^01[0125]\\d{8}$", message = "Phone number must be a valid Egyptian mobile number (11 digits).")
    private String phone;

    @Email
    @Size(max = 255)
    private String email;

    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters.")
    private String password;

    private SubjectEnum subject;

    @Size(max = 1000)
    private String bio;

    @Size(max = 2048)
    private String image;
}
