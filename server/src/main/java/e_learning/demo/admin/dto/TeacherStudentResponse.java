package e_learning.demo.admin.dto;

import e_learning.demo.constants.GradeEnum;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class TeacherStudentResponse {
    private Long studentId;
    private String firstName;
    private String lastName;
    private String phone;
    private GradeEnum year;
    private String courseId;
    private String courseName;
    private LocalDateTime enrolledAt;
}
