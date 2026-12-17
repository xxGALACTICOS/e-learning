package e_learning.demo.teacher;

import e_learning.demo.admin.dto.TeacherStudentResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
@Tag(name = "Teachers", description = "Teacher registration and profile endpoints.")
public class TeacherStudentsController {

    private final TeacherStudentsService teacherStudentsService;

    @GetMapping("/me/students")
    @Operation(summary = "List my students",
            description = "Protected: TEACHER (cookieAuth, approved). Returns students enrolled in this teacher's courses. NOTE: no teacher-course ownership exists in schema yet, so returns an empty list until ownership is modeled.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Students list"),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not TEACHER / not approved", content = @Content)
    })
    public ResponseEntity<List<TeacherStudentResponse>> myStudents(
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.TEACHER);
        return ResponseEntity.ok(teacherStudentsService.getStudentsForTeacherUser(currentUser.id()));
    }
}
