package e_learning.demo.Lesson;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Set;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import jakarta.servlet.http.HttpServletRequest;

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

    private static final Set<String> ALLOWED_MEDIA_DESTINATIONS = Set.of(
            "video", "audio", "image", "iframe", "embed", "object", "empty");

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
        Lesson lesson = this.lessonService.createLessonFromUpload(courseId, request, currentUser);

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
            @PathVariable String courseId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        List<LessonResponse> lessons = this.lessonService.getLessonsByCourseForActor(courseId, currentUser).stream()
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
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        return ResponseEntity.ok(this.lessonService.getLessonDetailsForActor(courseId, lessonId, currentUser));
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
        Lesson updated = this.lessonService.updateLesson(courseId, lessonId, request, currentUser);
        return ResponseEntity.ok(LessonResponse.from(updated));
    }

    @PatchMapping("/{lessonId}/material")
    public ResponseEntity<LessonResponse> replaceTutorialMaterial(
            @PathVariable String courseId,
            @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody ReplaceTutorialRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(LessonResponse.from(lessonService.replaceTutorialUrl(courseId, lessonId, request.url(), currentUser)));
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
        this.lessonService.deleteLesson(courseId, lessonId, currentUser);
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
        return ResponseEntity.ok(this.lessonService.getLessonPreview(courseId, lessonId, currentUser));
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
        currentUser.requireAnyRole(Role.STUDENT);
        return ResponseEntity.ok(this.lessonService.getLessonWatch(courseId, lessonId, currentUser));
    }

    @GetMapping("/{lessonId}/stream")
    @Operation(
            summary = "Stream protected lesson material bytes",
            description = "Streams protected lesson material directly through the backend using an HttpOnly JWT cookie "
                    + "and a short-lived, user-bound stream token. Blocks direct browser tab navigation and cross-site embedding.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<StreamingResponseBody> streamLessonMaterial(
            @PathVariable String courseId,
            @PathVariable String lessonId,
            @RequestParam(name = "st", required = false) String streamToken,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader,
            HttpServletRequest request,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        enforceEmbeddedMediaFetchPolicy(request, currentUser);

        LessonService.ProtectedMaterialStream materialStream;
        try {
            materialStream = this.lessonService.openProtectedStream(
                    courseId, lessonId, streamToken, rangeHeader, currentUser);
        } catch (LessonService.RangeNotSatisfiableException ex) {
            return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    .header(HttpHeaders.CONTENT_RANGE, "bytes */" + ex.getTotalLength())
                    .build();
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(materialStream.contentType()));
        headers.setContentLength(materialStream.contentLength());
        headers.set(HttpHeaders.ACCEPT_RANGES, "bytes");
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "inline");
        headers.setCacheControl(CacheControl.noStore().mustRevalidate().cachePrivate());
        headers.setPragma("no-cache");
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("Content-Security-Policy", "frame-ancestors 'self' http://localhost:4200 http://127.0.0.1:4200");
        if (materialStream.status() == HttpStatus.PARTIAL_CONTENT) {
            headers.set(HttpHeaders.CONTENT_RANGE,
                    "bytes " + materialStream.rangeStart() + "-" + materialStream.rangeEnd()
                            + "/" + materialStream.totalLength());
        }

        StreamingResponseBody body = outputStream -> {
            try (var in = materialStream.stream()) {
                byte[] buffer = new byte[16 * 1024];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    outputStream.write(buffer, 0, read);
                }
                outputStream.flush();
            } catch (IOException ignored) {
                // Client disconnected or seeked to a new range — normal for video streaming.
            }
        };

        return ResponseEntity.status(materialStream.status())
                .headers(headers)
                .body(body);
    }

    private void enforceEmbeddedMediaFetchPolicy(HttpServletRequest request, AuthenticatedUser currentUser) {
        String secFetchSite = request.getHeader("Sec-Fetch-Site");
        if ("cross-site".equalsIgnoreCase(secFetchSite)) {
            throw new AccessDeniedException("Cross-site material streaming is not permitted.");
        }

        if (currentUser.role() != Role.STUDENT) {
            return;
        }

        String secFetchMode = request.getHeader("Sec-Fetch-Mode");
        String secFetchDest = request.getHeader("Sec-Fetch-Dest");
        // Copying the stream URL into a new browser tab sends Sec-Fetch-Mode: navigate & Sec-Fetch-Dest: document.
        if ("navigate".equalsIgnoreCase(secFetchMode) && "document".equalsIgnoreCase(secFetchDest)) {
            throw new AccessDeniedException("Direct tab navigation to protected material is not allowed.");
        }
        if (StringUtils.hasText(secFetchDest)
                && !ALLOWED_MEDIA_DESTINATIONS.contains(secFetchDest.trim().toLowerCase())) {
            throw new AccessDeniedException("Unsupported media destination for protected material.");
        }
    }
}
