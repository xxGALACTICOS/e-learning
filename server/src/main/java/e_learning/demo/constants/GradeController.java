package e_learning.demo.constants;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Course.CourseRepository;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/grades")
@Tag(name = "Grades", description = "Grade endpoints for teacher/admin portals.")
public class GradeController {

    private final CourseRepository courseRepository;

    public GradeController(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    @GetMapping
    @Operation(
            summary = "List grades that have courses",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Returns grades that currently have at least one course.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Grades list", content = @Content(array = @ArraySchema(schema = @Schema(implementation = GradeResponse.class)))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content)
    })
    public ResponseEntity<List<GradeResponse>> getGrades(@CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        List<GradeEnum> gradesWithCourses = this.courseRepository.findDistinctGrades();
        List<GradeResponse> response = gradesWithCourses.stream()
                .map(g -> new GradeResponse(g.name(), g.getDisplayName()))
                .toList();
        return ResponseEntity.ok(response);
    }

    @Schema(description = "Grade option.")
    public record GradeResponse(
            @Schema(description = "Grade enum code", example = "SEC_1") String code,
            @Schema(description = "Localized display name", example = "الصف الأول الثانوي") String displayName) {
    }
}
