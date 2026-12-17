package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherDirectoryResponse;
import java.util.List;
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

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
@Tag(name = "Teachers", description = "Teacher registration and profile endpoints.")
public class TeacherController {

    private final TeacherService teacherService;

    @GetMapping
    @Operation(summary = "List approved teachers (public)",
            description = "Returns public profile fields for approved teachers only. Does not expose private contact details.")
    @ApiResponse(responseCode = "200", description = "Approved teacher directory")
    public ResponseEntity<List<TeacherDirectoryResponse>> getPublicDirectory() {
        return ResponseEntity.ok(teacherService.getPublicDirectory());
    }

    @GetMapping("/me")
    @Operation(summary = "Get my teacher profile",
            description = "Protected: TEACHER (cookieAuth, approved). Returns the authenticated teacher's profile.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile", content = @Content(schema = @Schema(implementation = TeacherProfileResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content)
    })
    public ResponseEntity<TeacherProfileResponse> getMyProfile(
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.ok(teacherService.getProfile(Long.valueOf(principal)));
    }
}
