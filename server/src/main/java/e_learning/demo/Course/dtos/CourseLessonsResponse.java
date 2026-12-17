package e_learning.demo.Course.dtos;

import java.util.List;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.sections.dto.SectionResponse;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;

public record CourseLessonsResponse(
        String id,
        String name,
        String description,
        GradeEnum grade,
        Integer price,
        String coverImage,
        String subject,
        List<SectionResponse> sections,
        List<LessonDetailResponse> lessons) {

    public static CourseLessonsResponse from(Course course, List<Section> sections, List<LessonDetailResponse> lessons) {
        return new CourseLessonsResponse(
                course.getId(),
                course.getName(),
                course.getDescription(),
                course.getGrade(),
                course.getPrice(),
                course.getCoverImage(),
                course.getSubject(),
                sections.stream().map(SectionResponse::from).toList(),
                lessons);
    }
}
