package e_learning.demo.homeworksubmission;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.homeworksubmission.dto.GradeHomeworkSubmissionRequest;
import e_learning.demo.homeworksubmission.dto.HomeworkSubmissionResponse;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Homework Submissions", description = "Student homework submission and instructor grading endpoints.")
public class HomeworkSubmissionController {

    private final HomeworkSubmissionService submissionService;

    @GetMapping("/students/me/homework-submissions")
    @Operation(summary = "List all of my homework submissions", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<List<HomeworkSubmissionResponse>> getMySubmissions(
            @Parameter(hidden = true) @AuthenticationPrincipal String phone) {
        return ResponseEntity.ok(submissionService.getMySubmissions(phone));
    }

    @GetMapping("/lessons/{lessonId}/homework/submission/me")
    @Operation(summary = "Get my homework submission for a lesson", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<HomeworkSubmissionResponse> getMySubmission(
            @Parameter(hidden = true) @AuthenticationPrincipal String phone,
            @PathVariable String lessonId) {
        return ResponseEntity.ok(submissionService.getMySubmission(phone, lessonId));
    }

    @PostMapping(value = "/lessons/{lessonId}/homework/submission", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload or replace my homework submission", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<HomeworkSubmissionResponse> submitHomework(
            @Parameter(hidden = true) @AuthenticationPrincipal String phone,
            @PathVariable String lessonId,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(submissionService.submitHomework(phone, lessonId, file));
    }

    @DeleteMapping("/lessons/{lessonId}/homework/submission/me")
    @Operation(summary = "Withdraw my ungraded homework submission", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<Void> deleteMySubmission(
            @Parameter(hidden = true) @AuthenticationPrincipal String phone,
            @PathVariable String lessonId) {
        submissionService.deleteMySubmission(phone, lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/homework-submissions")
    @Operation(summary = "List homework submissions for owned courses (or all for admin)", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<List<HomeworkSubmissionResponse>> listForStaff(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @RequestParam(required = false) String courseId,
            @RequestParam(required = false) HomeworkSubmissionStatus status) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(submissionService.listSubmissionsForStaff(currentUser, courseId, status));
    }

    @PatchMapping("/homework-submissions/{submissionId}/grade")
    @Operation(summary = "Grade a student homework submission", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<HomeworkSubmissionResponse> gradeSubmission(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @PathVariable Long submissionId,
            @Valid @RequestBody GradeHomeworkSubmissionRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(submissionService.gradeSubmission(currentUser, submissionId, request));
    }

    @GetMapping("/homework-submissions/{submissionId}/file")
    @Operation(summary = "Download an authorized homework submission attachment", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<Resource> downloadFile(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @PathVariable Long submissionId) {
        var download = submissionService.downloadSubmissionFile(currentUser, submissionId);
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        try {
            mediaType = MediaType.parseMediaType(download.contentType());
        } catch (Exception ignored) {
        }
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(download.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(download.resource());
    }
}
