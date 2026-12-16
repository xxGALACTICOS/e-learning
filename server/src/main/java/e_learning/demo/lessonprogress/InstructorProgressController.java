package e_learning.demo.lessonprogress;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.lessonprogress.dto.InstructorProgressRow;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/instructor")
@RequiredArgsConstructor
@Tag(name = "Instructor Progress", description = "Instructor/admin progress analytics for enrolled students.")
public class InstructorProgressController {

    private final InstructorProgressService instructorProgressService;

    @GetMapping("/progress")
    @Operation(summary = "List student progress rows",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Returns one row per enrollment with lesson completion, quiz average and engagement level. Optional `courseId` filter.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<List<InstructorProgressRow>> getProgress(
            @CurrentUser AuthenticatedUser currentUser,
            @RequestParam(required = false) String courseId) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.instructorProgressService.listProgress(courseId));
    }
}
