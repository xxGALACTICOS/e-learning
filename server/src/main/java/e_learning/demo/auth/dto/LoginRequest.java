package e_learning.demo.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Schema(description = "Login payload.")
public class LoginRequest {

    @NotBlank(message = "Email or phone is required.")
    @Schema(description = "Email or phone number", example = "01012345678")
    private String identifier;

    @NotBlank(message = "Password is required.")
    @Schema(example = "P@ssw0rd123")
    private String password;
}
