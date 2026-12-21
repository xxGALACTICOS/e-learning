package e_learning.demo.admin.dto;

import e_learning.demo.constants.GradeEnum;
import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AdminStudentResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String phone;
    private GradeEnum year;
    private int enrolledCoursesCount;
    private List<StudentEnrollmentSummary> enrollments;

    public record StudentEnrollmentSummary(
            String courseId,
            String courseName,
            LocalDateTime enrolledAt
    ) {}
}
