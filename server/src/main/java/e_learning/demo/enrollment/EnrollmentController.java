package e_learning.demo.enrollment;

import e_learning.demo.enrollment.dto.EnrollmentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/enrollments")
@RequiredArgsConstructor
@Tag(name = "Enrollments", description = "Student enrollment endpoints.")
public class EnrollmentController {
    private final EnrollmentService enrollmentService;

    @GetMapping("/me")
    @Operation(summary = "List my enrollments",
            description = "Protected: STUDENT (cookieAuth). Returns courses the authenticated student is enrolled in.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Enrollments", content = @Content(array = @ArraySchema(schema = @Schema(implementation = EnrollmentResponse.class)))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content)
    })
    public List<EnrollmentResponse> getMyEnrollments(@AuthenticationPrincipal String phone) {
        return enrollmentService.getMyEnrollments(phone);
    }
}
