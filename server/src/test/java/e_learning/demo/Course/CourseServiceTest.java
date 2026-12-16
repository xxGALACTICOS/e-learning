package e_learning.demo.Course;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.Types.Attachment.AttachmentRepository;
import e_learning.demo.Lesson.Types.Homework.HomeworkRepository;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.common.ConflictException;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.teacher.TeacherRepository;
import jakarta.persistence.EntityNotFoundException;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {

    @Mock
    private CourseRepository courseRepository;
    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private LessonService lessonService;
    @Mock
    private TutorialRepository tutorialRepository;
    @Mock
    private AttachmentRepository attachmentRepository;
    @Mock
    private HomeworkRepository homeworkRepository;
    @Mock
    private TeacherRepository teacherRepository;

    @InjectMocks
    private CourseService courseService;

    @Test
    void deleteCourseMarksCourseDeletedWithoutRemovingRelatedRows() {
        Course course = new Course();
        course.setId("course-1");
        when(courseRepository.findByIdAndDeletedAtIsNull("course-1")).thenReturn(Optional.of(course));

        courseService.deleteCourse("course-1");

        assertNotNull(course.getDeletedAt());
        verify(courseRepository).save(course);
        verify(lessonRepository, never()).deleteAll(any());
        verify(lessonService, never()).deleteLessonDependents(anyString());
    }

    @Test
    void deleteCourseThrowsWhenCourseDoesNotExist() {
        when(courseRepository.findByIdAndDeletedAtIsNull("missing")).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class, () -> courseService.deleteCourse("missing"));

        verify(courseRepository, never()).save(any());
    }

    @Test
    void createCourseRejectsDuplicateActiveNameAndGrade() {
        CreateCourseRequest request = new CreateCourseRequest(
                " Algebra 101 ", "Foundations", GradeEnum.SEC_1, 150, null,
                SubjectEnum.MATHEMATICS, CourseStatus.PUBLISHED, null);
        when(courseRepository.existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNull("Algebra 101", GradeEnum.SEC_1, 2L))
                .thenReturn(true);

        ConflictException error = assertThrows(ConflictException.class,
                () -> courseService.createCourse(request, 2L));

        verify(courseRepository, never()).save(any());
        assertNotNull(error.getMessage());
    }

    @Test
    void createCourseAllowsSameNameAndGradeForDifferentInstructors() {
        CreateCourseRequest request = new CreateCourseRequest(
                "Algebra 101", "Foundations", GradeEnum.SEC_1, 150, null,
                SubjectEnum.MATHEMATICS, CourseStatus.PUBLISHED, null);
        when(courseRepository.existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNull(
                "Algebra 101", GradeEnum.SEC_1, 3L)).thenReturn(false);
        when(courseRepository.save(any(Course.class))).thenAnswer(invocation -> {
            Course saved = invocation.getArgument(0);
            saved.setId("other-instructor-course");
            return saved;
        });

        Course created = courseService.createCourse(request, 3L);

        assertNotNull(created.getId());
        verify(courseRepository).save(any(Course.class));
    }

    @Test
    void createCourseAllowsNameReusedAfterSoftDelete() {
        CreateCourseRequest request = new CreateCourseRequest(
                "Algebra 101", "Foundations", GradeEnum.SEC_1, 150, null,
                SubjectEnum.MATHEMATICS, CourseStatus.PUBLISHED, null);
        when(courseRepository.existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNull("Algebra 101", GradeEnum.SEC_1, 2L))
                .thenReturn(false);
        when(courseRepository.save(any(Course.class))).thenAnswer(invocation -> {
            Course saved = invocation.getArgument(0);
            saved.setId("new-course");
            return saved;
        });

        Course created = courseService.createCourse(request, 2L);

        assertNotNull(created.getId());
        verify(courseRepository).save(any(Course.class));
    }
}
