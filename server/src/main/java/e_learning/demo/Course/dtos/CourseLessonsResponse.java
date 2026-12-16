package e_learning.demo.Course.dtos;

import java.util.List;

import e_learning.demo.Course.Course;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;

public record CourseLessonsResponse(
        String id,
        String name,
        String description,
        GradeEnum grade,
        Integer price,
        String coverImage,
        List<LessonDetailResponse> lessons) {

    public static CourseLessonsResponse from(Course course, List<LessonDetailResponse> lessons) {
        return new CourseLessonsResponse(
                course.getId(),
                course.getName(),
                course.getDescription(),
                course.getGrade(),
                course.getPrice(),
                course.getCoverImage(),
                lessons);
    }
}
