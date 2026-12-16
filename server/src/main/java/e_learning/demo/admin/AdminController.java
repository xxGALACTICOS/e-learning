package e_learning.demo.admin;

import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Admin-only management endpoints.")
public class AdminController {

    private final AdminService adminService;

    @PostMapping("/teachers")
    @Operation(summary = "Create/approve a teacher account",
            description = "Protected: ADMIN (cookieAuth). Creates a teacher account.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Teacher created", content = @Content(schema = @Schema(implementation = CreateTeacherResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "409", description = "Conflict (e.g. phone/email already used)", content = @Content)
    })
    public ResponseEntity<CreateTeacherResponse> createTeacher(
            @Valid @RequestBody CreateTeacherRequest request,
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createTeacher(request, Long.valueOf(principal)));
    }
}
