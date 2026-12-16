package e_learning.demo.Upload;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Upload.dtos.ConfirmUploadRequest;
import e_learning.demo.Upload.dtos.CreateHomeworkUploadRequest;
import e_learning.demo.Upload.dtos.CreateUploadRequest;
import e_learning.demo.Upload.dtos.UploadResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.Webhook.dtos.WebhookResponse;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/uploads")
@Tag(name = "Uploads", description = "Presigned S3 upload-intent endpoints for lesson materials.")
public class UploadController {

    private final UploadService uploadService;
    private final UploadConfirmationService uploadConfirmationService;

    public UploadController(UploadService uploadService, UploadConfirmationService uploadConfirmationService) {
        this.uploadService = uploadService;
        this.uploadConfirmationService = uploadConfirmationService;
    }

    @PostMapping
    @Operation(summary = "Create upload intent (presigned PUT URL)",
            description = "Protected: ADMIN or TEACHER. Returns a presigned S3 PUT URL and objectKey. Requires Idempotency-Key header. QUIZ uploads are not supported. After upload to S3, the S3 webhook confirms and creates the material+lesson.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Upload intent created/replayed", content = @Content(schema = @Schema(implementation = UploadResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request / missing Idempotency-Key / unsupported type", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Idempotency-Key reused with different payload", content = @Content)
    })
    public ResponseEntity<UploadResponse> createUpload(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Parameter(description = "Idempotency key for safe retries.", required = true, example = "upload-req-001")
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateUploadRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.uploadService.createUpload(idempotencyKey, request));
    }

    @PostMapping("/homework")
    @Operation(summary = "Create homework submission upload intent",
            description = "Protected: STUDENT (cookieAuth). Returns a presigned S3 PUT URL for a homework submission file.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Upload intent", content = @Content(schema = @Schema(implementation = UploadResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content)
    })
    public ResponseEntity<UploadResponse> createHomeworkUpload(
            @AuthenticationPrincipal String phone,
            @Valid @RequestBody CreateHomeworkUploadRequest request) {
        return ResponseEntity.ok(this.uploadService.createHomeworkSubmissionUpload(phone, request));
    }

    @PostMapping("/confirm")
    @Operation(summary = "Confirm an uploaded lesson material",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Confirms a pending upload and materializes its material + lesson (equivalent to the S3 webhook, for local/dev clients).",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Confirmation outcome", content = @Content(schema = @Schema(implementation = WebhookResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content)
    })
    public ResponseEntity<WebhookResponse> confirmUpload(
            @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody ConfirmUploadRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        var outcome = this.uploadConfirmationService.confirmIfPending(
                new UploadConfirmationService.S3ObjectCreatedEvent(
                        "confirm-" + System.currentTimeMillis(),
                        "local-confirm",
                        request.objectKey(),
                        request.sizeBytes(),
                        request.etag()));
        WebhookResponse response = switch (outcome.status()) {
            case CONFIRMED -> WebhookResponse.confirmed("confirm", false, outcome.lessonId(), outcome.materialId());
            case ALREADY_CONFIRMED -> WebhookResponse.confirmed("confirm", true, outcome.lessonId(), outcome.materialId());
            case IGNORED -> WebhookResponse.ignored("confirm");
        };
        return ResponseEntity.ok(response);
    }
}
