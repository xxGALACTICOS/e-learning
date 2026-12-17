package e_learning.demo.Course;

import e_learning.demo.Course.dtos.CourseLessonsResponse;
import e_learning.demo.Course.dtos.CourseResponse;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Read-only public catalogue. Returns PUBLISHED courses (plus ARCHIVED courses for already-enrolled students). */
@RestController
@RequestMapping("/api/v1/catalog")
@RequiredArgsConstructor
public class PublicCatalogController {
    private final CourseService courseService;
    private final CourseRepository courseRepository;
    private final TeacherRepository teacherRepository;
    private final StudentRepository studentRepository;

    @GetMapping("/stats")
    public ResponseEntity<PublicCatalogStatsResponse> getPublicStats() {
        long publishedCourses = courseRepository.countByStatus(CourseStatus.PUBLISHED);
        long approvedTeachers = teacherRepository.countByStatusAndUserAccount_DeletedAtIsNull(TeacherStatus.APPROVED);
        long totalStudents = studentRepository.count();
        return ResponseEntity.ok(new PublicCatalogStatsResponse(totalStudents, approvedTeachers, publishedCourses));
    }

    public record PublicCatalogStatsResponse(
            long enrolledStudents,
            long approvedTeachers,
            long publishedCourses
    ) {}

    @GetMapping("/courses")
    public ResponseEntity<Page<CourseResponse>> getCourses(
            @RequestParam(required = false) GradeEnum grade,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                courseService.getPublicCourses(grade, page, size).map(CourseResponse::from));
    }

    /** Public read-only course detail for students browsing the catalog. */
    @GetMapping("/courses/{id}")
    public ResponseEntity<CourseLessonsResponse> getCourse(
            @PathVariable String id,
            Authentication authentication) {
        String studentPhone = null;
        if (authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                        .anyMatch(a -> "ROLE_STUDENT".equals(a.getAuthority()))
                && authentication.getPrincipal() instanceof String phone) {
            studentPhone = phone;
        }
        return ResponseEntity.ok(courseService.getPublicCourseWithLessons(id, studentPhone));
    }
}
