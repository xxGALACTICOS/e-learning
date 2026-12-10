package e_learning.demo.lessonprogress.dto;

import lombok.Getter;
import lombok.AllArgsConstructor;
import java.util.List;

@Getter
@AllArgsConstructor
public class CourseProgressResponse {
    private String courseId;
    private long totalLessons;
    private long completedLessons;
    private double percentage;
    private List<String> completedLessonIds;
}
