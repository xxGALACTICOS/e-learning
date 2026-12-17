package e_learning.demo.Course;

import java.net.URI;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Course.dtos.CourseResponse;
import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Course.dtos.UpdateCourseRequest;
import e_learning.demo.Course.dtos.UpdateCourseStatusRequest;
import e_learning.demo.Course.dtos.CourseLessonsResponse;
import e_learning.demo.Course.dtos.MaterialResponse;
import jakarta.validation.Valid;

import java.util.List;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityNotFoundException;

@RestController
@RequestMapping("/api/v1/courses")
@Tag(name = "Courses", description = "Course catalog and course management endpoints.")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @PostMapping
    @Operation(
            summary = "Create a course",
            description = "Creates a new course. Requires an ADMIN or TEACHER JWT. " +
                    "The course name must be unique within the same grade (database constraint: name + grade).",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Course created",
                    content = @Content(schema = @Schema(implementation = Course.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request body", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "409", description = "Course with same name and grade already exists", content = @Content)
    })
    public ResponseEntity<CourseResponse> createCourse(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    required = true,
                    description = "Course creation payload",
                    content = @Content(schema = @Schema(implementation = CreateCourseRequest.class),
                            examples = @ExampleObject(value = "{\n  \"name\": \"Algebra 101\",\n  \"description\": \"Foundational algebra for secondary students.\",\n  \"grade\": \"SEC_1\",\n  \"price\": 150,\n  \"coverImage\": \"https://cdn.example.com/covers/algebra.png\"\n}")))
            @RequestBody CreateCourseRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        Course course = this.courseService.createCourse(request, currentUser);
        return ResponseEntity
                .created(URI.create("/api/v1/courses/" + course.getId()))
                .body(CourseResponse.from(course));
    }

    @GetMapping
    @Operation(
            summary = "List courses (paginated)",
            description = "Returns a paginated list of courses sorted by createdAt DESC. " +
                    "Use `grade` to filter by academic grade. `page` is 0-based. `size` is clamped to 1..100. " +
                    "Requires ADMIN or TEACHER JWT.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Page of courses"),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content)
    })
    public ResponseEntity<Page<CourseResponse>> getCourses(
            @Parameter(description = "Optional grade filter.", example = "SEC_1")
            @RequestParam(required = false) GradeEnum grade,
            @Parameter(description = "Optional publication status filter.", example = "PUBLISHED")
            @RequestParam(required = false) CourseStatus status,
            @Parameter(description = "0-based page index.", example = "0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size (1-100).", example = "20")
            @RequestParam(defaultValue = "20") int size,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(
                this.courseService.getCoursesForActor(grade, status, page, size, currentUser)
                        .map(CourseResponse::from));
    }

    @GetMapping("/materials")
    @Operation(
            summary = "List all course materials",
            description = "Returns material metadata (fileName, id, objectKey, type, lessonId, courseId) for lessons across courses. Requires ADMIN or TEACHER JWT.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Materials list"),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content)
    })
    public ResponseEntity<List<MaterialResponse>> getAllMaterials(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.courseService.getAllMaterials(currentUser));
    }

    @GetMapping("/{id}")
    @Operation(
            summary = "Get course by ID with lessons",
            description = "Returns course metadata and its lessons (ordered) with material metadata. Requires ADMIN or TEACHER JWT.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Course found"),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<CourseLessonsResponse> getCourse(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String id,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.courseService.getCourseWithLessonsForActor(id, currentUser));
    }

    @GetMapping("/{id}/materials")
    @Operation(
            summary = "List course materials",
            description = "Returns material metadata (fileName, material id/object key reference, type) for lessons in the course. Requires ADMIN or TEACHER JWT.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Materials list"),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<List<MaterialResponse>> getCourseMaterials(
            @Parameter(description = "Course ID (UUID).", required = true)
            @PathVariable String id,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.courseService.getCourseMaterials(id, currentUser));
    }

    @PatchMapping("/{id}")
    @Operation(
            summary = "Partially update a course",
            description = "Updates only the non-null fields of a course. Requires ADMIN or TEACHER JWT. " +
                    "Validation: name/description must not be blank when provided; price must be >= 0 when provided.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Course updated",
                    content = @Content(schema = @Schema(implementation = Course.class))),
            @ApiResponse(responseCode = "400", description = "Invalid patch payload", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<CourseResponse> updateCourse(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String id,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    required = true,
                    description = "Partial course update payload (all fields optional)",
                    content = @Content(schema = @Schema(implementation = UpdateCourseRequest.class),
                            examples = @ExampleObject(value = "{\n  \"name\": \"Algebra 101 (Updated)\",\n  \"price\": 200\n}")))
            @RequestBody UpdateCourseRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(CourseResponse.from(this.courseService.updateCourse(id, request, currentUser)));
    }

    @PatchMapping("/{id}/status")
    @Operation(
            summary = "Update a course's publication status",
            description = "Transitions a course between DRAFT, PUBLISHED, and ARCHIVED. Requires owning TEACHER or ADMIN.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<CourseResponse> updateCourseStatus(
            @PathVariable String id,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody UpdateCourseStatusRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(CourseResponse.from(this.courseService.updateCourseStatus(id, request.status(), currentUser)));
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Delete a course",
            description = "Deletes a course by ID. Requires ADMIN or TEACHER JWT. " +
                    "Note: deletion may fail with a conflict if related rows (lessons/enrollments/access codes/etc.) block the FK constraint.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Course deleted", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Course cannot be deleted because related records exist", content = @Content)
    })
    public ResponseEntity<Void> deleteCourse(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String id,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        this.courseService.deleteCourse(id, currentUser);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<String> handleNotFound(EntityNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
    }
}
