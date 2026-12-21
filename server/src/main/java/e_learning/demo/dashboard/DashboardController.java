package e_learning.demo.dashboard;

import e_learning.demo.dashboard.dto.DashboardResponse;
import e_learning.demo.dashboard.dto.StudentQuizResultResponse;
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
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Student dashboard endpoints.")
public class DashboardController {
    private final DashboardService dashboardService;

    @GetMapping("/me/dashboard")
    @Operation(summary = "Get my dashboard",
            description = "Protected: STUDENT (cookieAuth). Returns dashboard summary for the authenticated student.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dashboard", content = @Content(schema = @Schema(implementation = DashboardResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content)
    })
    public DashboardResponse getDashboard(@AuthenticationPrincipal String phone) {
        return dashboardService.getDashboard(phone);
    }

    @GetMapping("/me/quiz-results")
    @Operation(summary = "List my quiz results",
            description = "Protected: STUDENT (cookieAuth). Returns all submitted quiz results across the authenticated student's courses.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Quiz results", content = @Content(array = @ArraySchema(schema = @Schema(implementation = StudentQuizResultResponse.class)))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content)
    })
    public List<StudentQuizResultResponse> getMyQuizResults(@AuthenticationPrincipal String phone) {
        return dashboardService.getMyQuizResults(phone);
    }
}
