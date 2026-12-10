package e_learning.demo.enrollment.dto;
import e_learning.demo.constants.GradeEnum;
import lombok.Getter;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class EnrollmentResponse {
    private Long id;
    private String courseId;
    private String courseName;
    private String coverImage;
    private GradeEnum grade;
    private LocalDateTime enrolledAt;
}
