package e_learning.demo.publiccatalog;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.publiccatalog.dto.PublicCourseDetailResponse;
import e_learning.demo.publiccatalog.dto.PublicCourseResponse;
import e_learning.demo.publiccatalog.dto.PublicInstructorDetailResponse;
import e_learning.demo.teacher.dto.TeacherPublicResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Public Catalog", description = "Public, unauthenticated course and instructor discovery endpoints.")
public class PublicCatalogController {

    private final PublicCatalogService publicCatalogService;

    public PublicCatalogController(PublicCatalogService publicCatalogService) {
        this.publicCatalogService = publicCatalogService;
    }

    @GetMapping("/courses")
    @Operation(summary = "List published courses (public)",
            description = "Public. Returns published courses with instructor metadata. Optional `grade`, `subject`, and `search` filters.")
    public ResponseEntity<List<PublicCourseResponse>> listCourses(
            @RequestParam(required = false) GradeEnum grade,
            @RequestParam(required = false) SubjectEnum subject,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(this.publicCatalogService.listPublishedCourses(grade, subject, search));
    }

    @GetMapping("/courses/{courseId}")
    @Operation(summary = "Get a published course with lessons (public)",
            description = "Public. Returns a published course and its published lessons metadata.")
    public ResponseEntity<PublicCourseDetailResponse> getCourse(@PathVariable String courseId) {
        return ResponseEntity.ok(this.publicCatalogService.getPublishedCourse(courseId));
    }

    @GetMapping("/instructors")
    @Operation(summary = "List approved instructors (public)",
            description = "Public. Returns approved instructors with published course counts.")
    public ResponseEntity<List<TeacherPublicResponse>> listInstructors() {
        return ResponseEntity.ok(this.publicCatalogService.listPublicInstructors());
    }

    @GetMapping("/instructors/{username}")
    @Operation(summary = "Get an approved instructor profile and courses (public)",
            description = "Public. Looks up an instructor by generated username (or numeric id) and returns published courses.")
    public ResponseEntity<PublicInstructorDetailResponse> getInstructor(@PathVariable String username) {
        return ResponseEntity.ok(this.publicCatalogService.getPublicInstructor(username));
    }
}
