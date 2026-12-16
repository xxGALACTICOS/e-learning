package e_learning.demo.student.dto;

import e_learning.demo.constants.GradeEnum;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateStudentProfileRequest(
        @Size(max = 100, message = "First name must be at most 100 characters.")
        String firstName,

        @Size(max = 100, message = "Last name must be at most 100 characters.")
        String lastName,

        @Pattern(regexp = "^01[0125]\\d{8}$", message = "Phone number must be a valid Egyptian mobile number (11 digits).")
        String phone,

        GradeEnum year) {
}
