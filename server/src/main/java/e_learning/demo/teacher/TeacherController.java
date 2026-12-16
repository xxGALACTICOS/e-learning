package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherRegisterRequest;
import e_learning.demo.teacher.dto.TeacherRegistrationResponse;
import e_learning.demo.teacher.dto.UpdateTeacherProfileRequest;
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

    @PostMapping("/register")
    @Operation(summary = "Register as a teacher (public)",
            description = "Public. Submits a teacher registration request (subject to admin approval before login as teacher).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Registration submitted", content = @Content(schema = @Schema(implementation = TeacherRegistrationResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "409", description = "Phone/email already used", content = @Content)
    })
    public ResponseEntity<TeacherRegistrationResponse> register(
            @Valid @RequestBody TeacherRegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(teacherService.register(request));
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

    @PatchMapping("/me")
    @Operation(summary = "Update my teacher profile",
            description = "Protected: TEACHER (cookieAuth). Updates the authenticated teacher's profile fields.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile updated", content = @Content(schema = @Schema(implementation = TeacherProfileResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Phone/email already used", content = @Content)
    })
    public ResponseEntity<TeacherProfileResponse> updateMyProfile(
            @AuthenticationPrincipal String principal,
            @Valid @RequestBody UpdateTeacherProfileRequest request) {
        return ResponseEntity.ok(teacherService.updateProfile(Long.valueOf(principal), request));
    }
}
