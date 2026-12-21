package e_learning.demo.teacher.analytics;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.teacher.analytics.dto.InstructorProgressDashboardResponse;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/instructor")
@RequiredArgsConstructor
@Tag(name = "Instructor Analytics", description = "Real instructor course overview and student progress roster endpoints.")
public class InstructorProgressController {

    private final InstructorProgressService progressService;

    @GetMapping("/progress")
    @Operation(
            summary = "Get instructor course progress overview and student roster",
            description = "Protected: TEACHER (owned courses only) or ADMIN (all courses).",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<InstructorProgressDashboardResponse> getProgress(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @RequestParam(required = false) String courseId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) InstructorEngagementLevel engagement,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(
                progressService.getProgressDashboard(currentUser, courseId, search, engagement, page, size));
    }
}
