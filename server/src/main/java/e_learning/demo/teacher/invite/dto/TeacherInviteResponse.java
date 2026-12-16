package e_learning.demo.teacher.invite.dto;

import e_learning.demo.constants.SubjectEnum;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class TeacherInviteResponse {
    private String inviteId;
    private String token; // returned once on creation
    private String signupUrl;
    private LocalDateTime expiresAt;
    private String firstName;
    private String lastName;
    private String phone;
    private String email;
    private SubjectEnum subject;
}
