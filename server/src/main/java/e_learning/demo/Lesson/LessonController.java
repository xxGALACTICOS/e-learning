package e_learning.demo.Lesson;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.dtos.CreateLessonFromUploadRequest;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.Lesson.dtos.LessonResponse;
import e_learning.demo.Lesson.dtos.LessonWatchResponse;
import e_learning.demo.Lesson.dtos.UpdateLessonRequest;
import e_learning.demo.Lesson.dtos.ReplaceTutorialRequest;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/lessons")
@Tag(name = "Lessons", description = "Lesson management and lesson content access endpoints (scoped to a course).")
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @PostMapping
    @Operation(
            summary = "Create a lesson (upload, YouTube link, or reused material)",
            description = "Creates a lesson (and its material record) for a course. Requires ADMIN or TEACHER JWT. " +
                    "Supported lesson types: TUTORIAL, ATTACHMENT, HOMEWORK. QUIZ is rejected (use quiz endpoint). " +
                    "TUTORIAL supports 3 modes: (1) new upload via objectKey+sizeBytes(+contentType), " +
                    "(2) YouTube via youtubeUrl, (3) reuse an existing uploaded material via materialId or an existing objectKey. " +
                    "ATTACHMENT/HOMEWORK require objectKey+sizeBytes.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Lesson created",
                    content = @Content(schema = @Schema(implementation = LessonResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request (validation/type not supported)", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<LessonResponse> createLesson(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    required = true,
                    description = "Lesson metadata and uploaded object reference",
                    content = @Content(schema = @Schema(implementation = CreateLessonFromUploadRequest.class),
                            examples = @ExampleObject(value = "{\n  \"name\": \"Introduction to Algebra\",\n  \"description\": \"Covers variables and basic equations.\",\n  \"type\": \"TUTORIAL\",\n  \"sectionId\": \"section-uuid\",\n  \"position\": 1,\n  \"objectKey\": \"courses/c254bc2f-8fec-4921-bffe-3a186fc3cfce/tutorials/uuid-intro.mp4\",\n  \"sizeBytes\": 104857600,\n  \"contentType\": \"video/mp4\"\n}")))
            @Valid @RequestBody CreateLessonFromUploadRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        Lesson lesson = this.lessonService.createLessonFromUpload(courseId, request);

        return ResponseEntity
                .created(URI.create("/api/v1/courses/" + courseId + "/lessons/" + lesson.getId()))
                .body(LessonResponse.from(lesson));
    }

    @GetMapping
    @Operation(
            summary = "List lessons for a course (ordered)",
            description = "Returns all lessons for the given course ordered by position ASC. " +
                    "Returns 404 if the course does not exist.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "List of lessons (may be empty)",
                    content = @Content(array = @ArraySchema(schema = @Schema(implementation = LessonResponse.class)))),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<List<LessonResponse>> getLessons(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId) {
        List<LessonResponse> lessons = this.lessonService.getLessonsByCourse(courseId).stream()
                .map(LessonResponse::from)
                .toList();
        return ResponseEntity.ok(lessons);
    }

    @GetMapping("/{lessonId}")
    @Operation(
            summary = "Get lesson details",
            description = "Returns a single lesson (scoped to the course) including resolved material metadata " +
                    "(objectKey/url/contentType/sizeBytes) when available.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lesson details",
                    content = @Content(schema = @Schema(implementation = LessonDetailResponse.class))),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course or lesson not found (or lesson not in course)", content = @Content)
    })
    public ResponseEntity<LessonDetailResponse> getLesson(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId,
            @Parameter(description = "Lesson ID (UUID).", required = true, example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
            @PathVariable String lessonId) {
        return ResponseEntity.ok(this.lessonService.getLessonDetails(courseId, lessonId));
    }

    @PatchMapping("/{lessonId}")
    @Operation(
            summary = "Partially update a lesson",
            description = "Updates lesson metadata only (name, description, sectionId, position). " +
                    "Requires ADMIN or TEACHER JWT. Does not change lesson type or material.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lesson updated",
                    content = @Content(schema = @Schema(implementation = LessonResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid patch payload", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course or lesson not found (or lesson not in course)", content = @Content)
    })
    public ResponseEntity<LessonResponse> updateLesson(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId,
            @Parameter(description = "Lesson ID (UUID).", required = true, example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    required = true,
                    description = "Partial lesson update payload (all fields optional)",
                    content = @Content(schema = @Schema(implementation = UpdateLessonRequest.class),
                            examples = @ExampleObject(value = "{\n  \"name\": \"Intro (Updated)\",\n  \"sectionId\": \"section-uuid\",\n  \"position\": 2\n}")))
            @RequestBody UpdateLessonRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        Lesson updated = this.lessonService.updateLesson(courseId, lessonId, request);
        return ResponseEntity.ok(LessonResponse.from(updated));
    }

    @PatchMapping("/{lessonId}/material")
    public ResponseEntity<LessonResponse> replaceTutorialMaterial(
            @PathVariable String courseId,
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody ReplaceTutorialRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(LessonResponse.from(lessonService.replaceTutorialUrl(courseId, lessonId, request.url())));
    }

    @DeleteMapping("/{lessonId}")
    @Operation(
            summary = "Delete a lesson",
            description = "Deletes a lesson from a course. Requires ADMIN or TEACHER JWT. " +
                    "Note: this removes the lesson row only; it does not delete the material row or the S3 object.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Lesson deleted", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Authenticated user is not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course or lesson not found (or lesson not in course)", content = @Content)
    })
    public ResponseEntity<Void> deleteLesson(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId,
            @Parameter(description = "Lesson ID (UUID).", required = true, example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        this.lessonService.deleteLesson(courseId, lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{lessonId}/preview")
    @Operation(summary = "Get a temporary material URL for teacher preview",
            description = "Requires ADMIN or TEACHER JWT. Returns a short-lived S3 GET URL without requiring student enrollment.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<LessonWatchResponse> previewLesson(
            @PathVariable String courseId,
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.lessonService.getLessonPreview(courseId, lessonId));
    }

    @GetMapping("/{lessonId}/watch")
    @Operation(
            summary = "Get a presigned watch/download URL for a lesson",
            description = "Returns a temporary presigned S3 GET URL for the lesson material. " +
                    "Requires STUDENT JWT and the student must be enrolled in the course. " +
                    "The lesson must belong to the course and its material must have an objectKey.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Presigned watch URL",
                    content = @Content(schema = @Schema(implementation = LessonWatchResponse.class))),
            @ApiResponse(responseCode = "400", description = "Lesson material does not have an object key", content = @Content),
            @ApiResponse(responseCode = "401", description = "Missing or invalid JWT", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not a STUDENT or student not enrolled in the course", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course or lesson not found (or lesson not in course)", content = @Content)
    })
    public ResponseEntity<LessonWatchResponse> watchLesson(
            @Parameter(description = "Course ID (UUID).", required = true, example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
            @PathVariable String courseId,
            @Parameter(description = "Lesson ID (UUID).", required = true, example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        return ResponseEntity.ok(this.lessonService.getLessonWatch(courseId, lessonId, currentUser.id()));
    }
}
