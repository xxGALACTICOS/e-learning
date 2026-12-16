package e_learning.demo.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AdminDashboardStatsResponse {
    private long totalStudents;
    private long totalTeachers;
    private long totalCourses;
    private long pendingTeachers;
}
