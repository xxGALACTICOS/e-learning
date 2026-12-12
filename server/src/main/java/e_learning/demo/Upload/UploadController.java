package e_learning.demo.Upload;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Upload.dtos.CreateUploadRequest;
import e_learning.demo.Upload.dtos.UploadResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/uploads")
public class UploadController {

    private final UploadService uploadService;

    public UploadController(UploadService uploadService) {
        this.uploadService = uploadService;
    }

    @PostMapping
    public ResponseEntity<UploadResponse> createUpload(
            @CurrentUser AuthenticatedUser currentUser,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateUploadRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.uploadService.createUpload(idempotencyKey, request));
    }
}
