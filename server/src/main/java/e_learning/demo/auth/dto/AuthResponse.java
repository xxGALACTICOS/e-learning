package e_learning.demo.auth.dto;

import e_learning.demo.constants.GradeEnum;

import lombok.Getter;
import lombok.AllArgsConstructor;

@Getter
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private Long id;
    private String firstName;
    private String lastName;
    private String phone;
    private GradeEnum year;
    private e_learning.demo.user.Role role;
}
