package e_learning.demo.Course.dtos;

import e_learning.demo.Course.CourseStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateCourseStatusRequest(
        @NotNull(message = "Course status is required.")
        CourseStatus status
) {
}
