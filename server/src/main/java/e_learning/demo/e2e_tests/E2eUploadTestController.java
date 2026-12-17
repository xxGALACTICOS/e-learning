package e_learning.demo.e2e_tests;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Upload.dtos.CreateUploadRequest;
import e_learning.demo.Upload.dtos.UploadResponse;
import e_learning.demo.Webhook.dtos.WebhookResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@ConditionalOnProperty(name = "app.e2e.enabled", havingValue = "true")
@RequestMapping("/api/v1/e2e")
@Tag(name = "E2E Test", description = "Public (no auth) test endpoints for local/e2e flows. Not for production use.")
public class E2eUploadTestController {

    private final E2eTestService e2eTestService;

    public E2eUploadTestController(E2eTestService e2eTestService) {
        this.e2eTestService = e2eTestService;
    }

    @PostMapping("/courses/mock")
    @Operation(summary = "[E2E] Create/get mock course", description = "Public test endpoint (no auth).")
    public ResponseEntity<Course> createMockCourse(@RequestBody(required = false) CreateCourseRequest request) {
        Course course = request == null ? this.e2eTestService.ensureMockCourse() : this.e2eTestService.createMockCourse(request);
        return ResponseEntity.ok(course);
    }

    @PostMapping("/uploads")
    @Operation(summary = "[E2E] Create upload intent", description = "Public test endpoint (no auth). Same logic as real upload.")
    public ResponseEntity<UploadResponse> createUpload(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CreateUploadRequest request) {
        String key = (idempotencyKey == null || idempotencyKey.isBlank())
                ? "e2e-" + System.currentTimeMillis()
                : idempotencyKey;
        return ResponseEntity.ok(this.e2eTestService.createUpload(key, request));
    }

    @PostMapping("/uploads/confirm")
    @Operation(summary = "[E2E] Confirm upload (simulate S3 webhook)", description = "Public test endpoint (no auth). Materializes lesson from pending upload.")
    public ResponseEntity<WebhookResponse> confirmUpload(@RequestBody ConfirmUploadRequest request) {
        return ResponseEntity.ok(this.e2eTestService.confirmUpload(request.objectKey(), request.sizeBytes(), request.etag()));
    }

    @PostMapping("/uploads/confirm/{*objectKey}")
    @Operation(summary = "[E2E] Confirm upload by object key", description = "Public test endpoint (no auth).")
    public ResponseEntity<WebhookResponse> confirmUploadByPath(@PathVariable("objectKey") String objectKey) {
        String normalized = objectKey.startsWith("/") ? objectKey.substring(1) : objectKey;
        return ResponseEntity.ok(this.e2eTestService.confirmUpload(normalized, null, null));
    }

    public record ConfirmUploadRequest(String objectKey, Long sizeBytes, String etag) {
    }
}
