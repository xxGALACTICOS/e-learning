package e_learning.demo.auth.dto;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonAlias;
@Getter @Setter
public class LoginRequest {
    @NotBlank(message = "Email or phone is required.")
    @JsonAlias("phone")
    private String identifier;
    @NotBlank(message = "Password is required.")
    private String password;
}