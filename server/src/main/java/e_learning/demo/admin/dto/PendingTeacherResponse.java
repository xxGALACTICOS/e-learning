package e_learning.demo.admin.dto;

import e_learning.demo.teacher.TeacherStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class PendingTeacherResponse {
    private Long teacherId;
    private Long userId;
    private String firstName;
    private String lastName;
    private String phone;
    private String email;
    private String specialization;
    private String bio;
    private TeacherStatus status;
    private LocalDateTime registeredAt;
}