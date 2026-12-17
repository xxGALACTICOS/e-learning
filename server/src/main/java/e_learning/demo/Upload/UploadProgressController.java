package e_learning.demo.Upload;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;

@RestController
@RequestMapping("/api/v1/uploads")
public class UploadProgressController {
    private final UploadProgressService progressService;

    public UploadProgressController(UploadProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping(value = "/{uploadId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter events(@CurrentUser AuthenticatedUser currentUser, @PathVariable String uploadId) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return progressService.subscribe(uploadId);
    }
}
