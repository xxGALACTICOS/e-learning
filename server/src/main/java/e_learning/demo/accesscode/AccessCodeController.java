package e_learning.demo.accesscode;

import e_learning.demo.accesscode.dto.AccessCodeBatchResponse;
import e_learning.demo.accesscode.dto.CreateAccessCodesRequest;
import e_learning.demo.accesscode.dto.RedeemCodeRequest;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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
@RequestMapping("/api/v1/access-codes")
@RequiredArgsConstructor
@Tag(name = "Access Codes", description = "Course access code redemption and admin generation/listing.")
public class AccessCodeController {
    private final AccessCodeService accessCodeService;

    @PostMapping("/redeem")
    @Operation(summary = "Redeem an access code",
            description = "Protected: STUDENT (cookieAuth). Redeems an access code for a course and enrolls the student.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Code redeemed / enrolled", content = @Content(schema = @Schema(implementation = EnrollmentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request / code does not belong to course", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Code or student/course not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Code already redeemed / already enrolled", content = @Content)
    })
    public ResponseEntity<EnrollmentResponse> redeem(
            @Parameter(hidden = true) @AuthenticationPrincipal String phone,
            @Valid @RequestBody RedeemCodeRequest request) {
        EnrollmentResponse response = accessCodeService.redeemCode(
                phone, request.getCourseId(), request.getCode());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /** ADMIN only: generate a batch of codes for a course and return them. */
    @PostMapping("/generate")
    @Operation(summary = "Generate access code batch",
            description = "Protected: ADMIN (cookieAuth). Generates a batch of unique access codes for a course.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Batch generated", content = @Content(schema = @Schema(implementation = AccessCodeBatchResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Could not generate unique codes", content = @Content)
    })
    public ResponseEntity<AccessCodeBatchResponse> generateCodes(
            @Valid @RequestBody CreateAccessCodesRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accessCodeService.generateCodes(request.courseId(), request.count()));
    }

    /** ADMIN only: list all code batches for a course (generated + used). */
    @GetMapping
    @Operation(summary = "List access code batches for a course",
            description = "Protected: ADMIN (cookieAuth). Lists all code batches for a course (newest first).",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Batches list"),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<List<AccessCodeBatchResponse>> getBatchesByCourse(
            @Parameter(description = "Course ID", required = true) @RequestParam String courseId) {
        return ResponseEntity.ok(accessCodeService.getBatchesByCourse(courseId));
    }
}
