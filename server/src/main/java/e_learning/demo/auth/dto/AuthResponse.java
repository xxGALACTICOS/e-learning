package e_learning.demo.auth.dto;

import e_learning.demo.constants.GradeEnum;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Schema(description = "Authenticated user profile (JWT is delivered via HttpOnly access_token cookie, not in body).")
public class AuthResponse {
    @Schema(example = "1") private Long id;
    @Schema(example = "Ahmed") private String firstName;
    @Schema(example = "Hassan") private String lastName;
    @Schema(example = "01012345678") private String phone;
    @Schema(description = "Student grade/year (null for non-students)", nullable = true) private GradeEnum year;
    @Schema(example = "STUDENT") private Role role;
}
