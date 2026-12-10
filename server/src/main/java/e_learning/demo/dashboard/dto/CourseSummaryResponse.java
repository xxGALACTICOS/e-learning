package e_learning.demo.dashboard.dto;
import lombok.Getter;
import lombok.AllArgsConstructor;

@Getter
@AllArgsConstructor
public class CourseSummaryResponse {
    private String courseId;
    private String courseName;
    private String coverImage;
    private long totalLessons;
    private long completedLessons;
    private double progress;
    private long completedQuizzes;
    private Double averageGrade;
}