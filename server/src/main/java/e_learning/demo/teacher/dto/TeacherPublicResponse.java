package e_learning.demo.teacher.dto;

import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.teacher.TeacherStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TeacherPublicResponse {
    private Long id;
    private String username;
    private String firstName;
    private String lastName;
    private String name;
    private String image;
    private String bio;
    private SubjectEnum subject;
    private String specialization;
    private TeacherStatus status;
    private long courseCount;
}
