package e_learning.demo.admin.dto;

import e_learning.demo.teacher.TeacherStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class TeacherReviewResponse {
    private Long teacherId;
    private TeacherStatus status;
    private LocalDateTime reviewedAt;
    private String message;
}