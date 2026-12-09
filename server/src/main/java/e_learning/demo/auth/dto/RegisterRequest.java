package e_learning.demo.auth.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterRequest {

    @NotBlank
    private String firstName;

    @NotBlank
    private String lastName;

    @NotBlank
    @Pattern(regexp = "^01[0125]\\d{8}$")
    private String phone;

    @NotBlank
    private String year;

    @NotBlank
    @Size(min = 8)
    private String password;
}