package e_learning.demo.Course.dtos;

import java.time.LocalDateTime;
import java.util.List;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;

public record CourseLessonsResponse(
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
        int lessonCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<LessonDetailResponse> lessons) {

    public static CourseLessonsResponse from(Course course, List<LessonDetailResponse> lessons, String instructorName) {
        return new CourseLessonsResponse(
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
                lessons == null ? 0 : lessons.size(),
                course.getCreatedAt(),
                course.getUpdatedAt(),
                lessons);
    }
}
