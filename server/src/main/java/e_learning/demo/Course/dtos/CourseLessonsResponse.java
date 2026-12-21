package e_learning.demo.Course.dtos;

import java.util.List;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.sections.dto.SectionResponse;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.teacher.Teacher;

public record CourseLessonsResponse(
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
        List<SectionResponse> sections,
        List<LessonDetailResponse> lessons) {

    public static CourseLessonsResponse from(Course course, List<Section> sections, List<LessonDetailResponse> lessons) {
        Teacher teacher = course.getTeacher();
        String teacherName = null;
        if (teacher != null && teacher.getUserAccount() != null) {
            teacherName = (teacher.getUserAccount().getFirstName() + " " + teacher.getUserAccount().getLastName()).trim();
        }
        return new CourseLessonsResponse(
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
                sections.stream().map(SectionResponse::from).toList(),
                lessons);
    }
}
