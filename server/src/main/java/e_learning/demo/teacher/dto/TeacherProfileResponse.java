package e_learning.demo.teacher.dto;

import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.teacher.TeacherStatus;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TeacherProfileResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String phone;
    private String specialization;
    private String bio;
    private SubjectEnum subject;
    private String profileImageUrl;
    private List<TeachingDetailGroupDto> teachingDetails;
    private TeacherStatus status;
}
