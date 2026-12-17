package e_learning.demo.Course;

import e_learning.demo.constants.GradeEnum;
import e_learning.demo.Course.dtos.CourseLessonsResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Read-only public catalogue. Authoring endpoints remain on CourseController and protected. */
@RestController
@RequestMapping("/api/v1/catalog")
@RequiredArgsConstructor
public class PublicCatalogController {
    private final CourseService courseService;

    @GetMapping("/courses")
    public ResponseEntity<Page<Course>> getCourses(
            @RequestParam(required = false) GradeEnum grade,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(courseService.getAllCourses(grade, page, size));
    }

    /** Public read-only course detail for students browsing the catalog. */
    @GetMapping("/courses/{id}")
    public ResponseEntity<CourseLessonsResponse> getCourse(@PathVariable String id) {
        return ResponseEntity.ok(courseService.getCourseWithLessons(id));
    }
}
