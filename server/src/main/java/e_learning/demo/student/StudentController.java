package e_learning.demo.student;

import e_learning.demo.student.dto.StudentResponse;
import e_learning.demo.student.dto.UpdateStudentProfileRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
@Tag(name = "Students", description = "Student profile endpoints.")
public class StudentController {
    private final StudentService studentService;

    @GetMapping("/me")
    @Operation(summary = "Get my student profile",
            description = "Protected: STUDENT (cookieAuth). Returns the authenticated student's profile.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile", content = @Content(schema = @Schema(implementation = StudentResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Student not found", content = @Content)
    })
    public ResponseEntity<StudentResponse> getProfile(
            @AuthenticationPrincipal String phone) {
        return ResponseEntity.ok(studentService.getProfile(phone));
    }

    @PatchMapping("/me")
    @Operation(summary = "Update my student profile",
            description = "Protected: STUDENT (cookieAuth). Updates the authenticated student's name, phone and academic year.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile updated", content = @Content(schema = @Schema(implementation = StudentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Student not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Phone number already registered", content = @Content)
    })
    public ResponseEntity<StudentResponse> updateProfile(
            @AuthenticationPrincipal String phone,
            @Valid @RequestBody UpdateStudentProfileRequest request) {
        return ResponseEntity.ok(studentService.updateProfile(phone, request));
    }
}
