package e_learning.demo.publiccatalog.dto;

import java.time.LocalDateTime;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;

public record PublicCourseResponse(
        String id,
        String name,
        String description,
        GradeEnum grade,
        Integer price,
        String coverImage,
        SubjectEnum subject,
        CourseStatus status,
        String code,
        Long teacherId,
        String instructorName,
        String instructorUsername,
        int lessonCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static PublicCourseResponse from(
            Course course,
            String instructorName,
            String instructorUsername,
            int lessonCount) {
        return new PublicCourseResponse(
                course.getId(),
                course.getName(),
                course.getDescription(),
                course.getGrade(),
                course.getPrice(),
                course.getCoverImage(),
                course.getSubject(),
                course.getStatus(),
                course.getCode(),
                course.getTeacherId(),
                instructorName,
                instructorUsername,
                lessonCount,
                course.getCreatedAt(),
                course.getUpdatedAt());
    }
}
