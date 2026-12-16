package e_learning.demo.publiccatalog;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.publiccatalog.dto.PublicCourseDetailResponse;
import e_learning.demo.publiccatalog.dto.PublicCourseResponse;
import e_learning.demo.publiccatalog.dto.PublicInstructorDetailResponse;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.teacher.dto.TeacherPublicResponse;
import e_learning.demo.user.UserAccount;
import jakarta.persistence.EntityNotFoundException;

@Service
public class PublicCatalogService {

    private final CourseRepository courseRepository;
    private final TeacherRepository teacherRepository;
    private final LessonRepository lessonRepository;
    private final LessonService lessonService;

    public PublicCatalogService(
            CourseRepository courseRepository,
            TeacherRepository teacherRepository,
            LessonRepository lessonRepository,
            LessonService lessonService) {
        this.courseRepository = courseRepository;
        this.teacherRepository = teacherRepository;
        this.lessonRepository = lessonRepository;
        this.lessonService = lessonService;
    }

    @Transactional(readOnly = true)
    public List<PublicCourseResponse> listPublishedCourses(GradeEnum grade, SubjectEnum subject, String search) {
        String query = StringUtils.hasText(search) ? search.trim().toLowerCase(Locale.ROOT) : null;
        return this.courseRepository.findByStatusAndDeletedAtIsNullOrderByCreatedAtDesc(CourseStatus.PUBLISHED).stream()
                .filter(course -> grade == null || course.getGrade() == grade)
                .filter(course -> subject == null || course.getSubject() == subject)
                .filter(course -> query == null
                        || contains(course.getName(), query)
                        || contains(course.getDescription(), query)
                        || contains(course.getCode(), query))
                .map(this::toPublicCourse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicCourseDetailResponse getPublishedCourse(String courseId) {
        Course course = this.courseRepository.findByIdAndDeletedAtIsNull(courseId)
                .filter(found -> found.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new EntityNotFoundException("Published course not found: " + courseId));
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<LessonDetailResponse> publishedLessons = new ArrayList<>();
        for (Lesson lesson : lessons) {
            if (!lesson.isPublished()) {
                continue;
            }
            publishedLessons.add(this.lessonService.getLessonDetails(courseId, lesson.getId()));
        }
        return new PublicCourseDetailResponse(
                toPublicCourse(course, publishedLessons.size()),
                publishedLessons);
    }

    @Transactional(readOnly = true)
    public List<TeacherPublicResponse> listPublicInstructors() {
        return this.teacherRepository.findAllByStatus(TeacherStatus.APPROVED).stream()
                .map(this::toPublicInstructor)
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicInstructorDetailResponse getPublicInstructor(String username) {
        List<Teacher> approved = this.teacherRepository.findAllByStatus(TeacherStatus.APPROVED);
        Teacher match = approved.stream()
                .filter(teacher -> usernameMatches(teacher, username))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Instructor not found: " + username));

        List<PublicCourseResponse> courses = this.courseRepository.findByTeacherIdAndDeletedAtIsNull(match.getId()).stream()
                .filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                .map(this::toPublicCourse)
                .toList();
        return new PublicInstructorDetailResponse(toPublicInstructor(match), courses);
    }

    private PublicCourseResponse toPublicCourse(Course course) {
        int lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(course.getId()).size();
        return toPublicCourse(course, lessons);
    }

    private PublicCourseResponse toPublicCourse(Course course, int lessonCount) {
        Teacher teacher = course.getTeacherId() == null
                ? null
                : this.teacherRepository.findById(course.getTeacherId()).orElse(null);
        return PublicCourseResponse.from(
                course,
                instructorName(teacher),
                username(teacher),
                lessonCount);
    }

    private TeacherPublicResponse toPublicInstructor(Teacher teacher) {
        UserAccount user = teacher.getUserAccount();
        String firstName = user != null ? user.getFirstName() : null;
        String lastName = user != null ? user.getLastName() : null;
        String name = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
        long courseCount = this.courseRepository.findByTeacherIdAndDeletedAtIsNull(teacher.getId()).stream()
                .filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                .count();
        return new TeacherPublicResponse(
                teacher.getId(),
                username(teacher),
                firstName,
                lastName,
                name,
                teacher.getProfileImage(),
                teacher.getBio(),
                teacher.getSubject(),
                teacher.getSpecialization(),
                teacher.getStatus(),
                courseCount);
    }

    private boolean usernameMatches(Teacher teacher, String username) {
        if (username == null || username.isBlank()) {
            return false;
        }
        return username.equals(username(teacher)) || username.equals(String.valueOf(teacher.getId()));
    }

    private String username(Teacher teacher) {
        if (teacher == null) {
            return null;
        }
        UserAccount user = teacher.getUserAccount();
        if (user != null) {
            String raw = ((user.getFirstName() != null ? user.getFirstName() : "") + " "
                    + (user.getLastName() != null ? user.getLastName() : "")).trim();
            String slug = raw.toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9]+", "-")
                    .replaceAll("^-+|-+$", "");
            if (StringUtils.hasText(slug)) {
                return slug;
            }
        }
        return "instructor-" + teacher.getId();
    }

    private static String instructorName(Teacher teacher) {
        if (teacher == null || teacher.getUserAccount() == null) {
            return null;
        }
        UserAccount user = teacher.getUserAccount();
        String name = ((user.getFirstName() != null ? user.getFirstName() : "") + " "
                + (user.getLastName() != null ? user.getLastName() : "")).trim();
        return StringUtils.hasText(name) ? name : null;
    }

    private static boolean contains(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }
}
