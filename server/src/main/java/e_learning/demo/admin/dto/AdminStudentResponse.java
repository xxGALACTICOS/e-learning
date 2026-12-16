package e_learning.demo.admin.dto;

import e_learning.demo.constants.GradeEnum;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminStudentResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String phone;
    private String email;
    private GradeEnum year;
    private LocalDateTime createdAt;
}
