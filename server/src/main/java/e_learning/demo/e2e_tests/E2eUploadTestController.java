package e_learning.demo.e2e_tests;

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
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/e2e")
public class E2eUploadTestController {

    private final E2eTestService e2eTestService;

    public E2eUploadTestController(E2eTestService e2eTestService) {
        this.e2eTestService = e2eTestService;
    }

    /** Creates (or returns) a mock course so the upload flow has a real courseId. */
    @PostMapping("/courses/mock")
    public ResponseEntity<Course> createMockCourse(@RequestBody(required = false) CreateCourseRequest request) {
        Course course = request == null ? this.e2eTestService.ensureMockCourse() : this.e2eTestService.createMockCourse(request);
        return ResponseEntity.ok(course);
    }

    /** No-auth upload intent (same logic as real upload). */
    @PostMapping("/uploads")
    public ResponseEntity<UploadResponse> createUpload(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CreateUploadRequest request) {
        String key = (idempotencyKey == null || idempotencyKey.isBlank())
                ? "e2e-" + System.currentTimeMillis()
                : idempotencyKey;
        return ResponseEntity.ok(this.e2eTestService.createUpload(key, request));
    }

    /**
     * No-auth confirmation step for local testing (simulates S3 webhook effect).
     * Creates material + lesson + links to course for the given uploaded objectKey.
     */
    @PostMapping("/uploads/confirm")
    public ResponseEntity<WebhookResponse> confirmUpload(@RequestBody ConfirmUploadRequest request) {
        return ResponseEntity.ok(this.e2eTestService.confirmUpload(request.objectKey(), request.sizeBytes(), request.etag()));
    }

    /** Convenience: confirm by path object key (URL-encoded). */
    @PostMapping("/uploads/confirm/{*objectKey}")
    public ResponseEntity<WebhookResponse> confirmUploadByPath(@PathVariable("objectKey") String objectKey) {
        String normalized = objectKey.startsWith("/") ? objectKey.substring(1) : objectKey;
        return ResponseEntity.ok(this.e2eTestService.confirmUpload(normalized, null, null));
    }

    public record ConfirmUploadRequest(String objectKey, Long sizeBytes, String etag) {
    }
}
