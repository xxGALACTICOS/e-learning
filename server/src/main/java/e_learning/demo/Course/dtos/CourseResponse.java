package e_learning.demo.Course.dtos;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.teacher.Teacher;
import java.time.LocalDateTime;

public record CourseResponse(
        String id,
        String name,
        String description,
        GradeEnum grade,
        Integer price,
        String coverImage,
        String subject,
        CourseStatus status,
        Long teacherId,
        String teacherName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static CourseResponse from(Course course) {
        Teacher teacher = course.getTeacher();
        String teacherName = null;
        if (teacher != null && teacher.getUserAccount() != null) {
            teacherName = (teacher.getUserAccount().getFirstName() + " " + teacher.getUserAccount().getLastName()).trim();
        }
        return new CourseResponse(
                course.getId(),
                course.getName(),
                course.getDescription(),
                course.getGrade(),
                course.getPrice(),
                course.getCoverImage(),
                course.getSubject(),
                course.getStatus(),
                course.getTeacherId(),
                teacherName,
                course.getCreatedAt(),
                course.getUpdatedAt());
    }
}
