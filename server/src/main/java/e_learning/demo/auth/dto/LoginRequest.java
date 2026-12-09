package e_learning.demo.auth.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginRequest {

    @NotBlank
    @Pattern(regexp = "^01[0125]\\d{8}$")
    private String phone;

    @NotBlank
    private String password;
}