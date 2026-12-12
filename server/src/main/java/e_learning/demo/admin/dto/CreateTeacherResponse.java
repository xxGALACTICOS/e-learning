package e_learning.demo.admin.dto;

import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.constants.SubjectEnum;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class CreateTeacherResponse {
    private Long teacherId;
    private String firstName;
    private String lastName;
    private String phone;
    private SubjectEnum subject;
    private TeacherStatus status;
    private String message;
}
