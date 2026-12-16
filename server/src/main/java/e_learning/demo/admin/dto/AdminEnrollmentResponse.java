package e_learning.demo.admin.dto;

import e_learning.demo.constants.GradeEnum;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminEnrollmentResponse {
    private Long id;
    private Long studentId;
    private String studentName;
    private String studentPhone;
    private GradeEnum studentYear;
    private String courseId;
    private String courseName;
    private GradeEnum courseGrade;
    private LocalDateTime enrolledAt;
}
