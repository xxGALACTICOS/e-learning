package e_learning.demo.accesscode;

import e_learning.demo.accesscode.dto.RedeemCodeRequest;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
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
@RequestMapping("/api/v1/access-codes")
@RequiredArgsConstructor
@Tag(name = "Access Codes", description = "Course access code redemption (and admin code management).")
public class AccessCodeController {
    private final AccessCodeService accessCodeService;

    @PostMapping("/redeem")
    @Operation(summary = "Redeem an access code",
            description = "Protected: STUDENT (cookieAuth). Redeems a course access code and enrolls the student.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Code redeemed / enrollment created", content = @Content(schema = @Schema(implementation = EnrollmentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request/code", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course/code not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Code already used / already enrolled", content = @Content)
    })
    public ResponseEntity<EnrollmentResponse> redeemCode(
            @AuthenticationPrincipal String phone,
            @Valid @RequestBody RedeemCodeRequest request) {
        EnrollmentResponse response = accessCodeService.redeemCode(
                phone, request.getCourseId(), request.getCode());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
