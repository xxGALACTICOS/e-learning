package e_learning.demo.dashboard.dto;
import lombok.Getter;
import lombok.AllArgsConstructor;
import java.util.List;

@Getter
@AllArgsConstructor
public class DashboardResponse {
    private int enrolledCourses;
    private double overallProgress;
    private long completedQuizzes;
    private List<CourseSummaryResponse> courses;
}