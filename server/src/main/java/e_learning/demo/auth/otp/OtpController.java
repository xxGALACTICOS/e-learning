package e_learning.demo.auth.otp;

import e_learning.demo.auth.otp.dto.OtpResponse;
import e_learning.demo.auth.otp.dto.OtpVerificationResponse;
import e_learning.demo.auth.otp.dto.SendOtpRequest;
import e_learning.demo.auth.otp.dto.VerifyOtpRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/otp")
@RequiredArgsConstructor
@Tag(name = "Auth OTP", description = "Public SMS OTP endpoints for signup and password reset.")
public class OtpController {

    private final OtpService otpService;

    @PostMapping("/send")
    @Operation(summary = "Send OTP", description = "Public. Sends a 6-digit OTP by SMS. Rate-limited (cooldown + per-hour cap). For PASSWORD_RESET on unknown numbers returns a generic response.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "OTP sent (or generic response)", content = @Content(schema = @Schema(implementation = OtpResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "409", description = "Phone already registered (SIGNUP)", content = @Content),
            @ApiResponse(responseCode = "429", description = "Too many requests", content = @Content),
            @ApiResponse(responseCode = "502", description = "SMS delivery failed", content = @Content)
    })
    public ResponseEntity<OtpResponse> send(@Valid @RequestBody SendOtpRequest request) {
        OtpResponse response = otpService.send(request.phone(), request.purpose(), request.inviteToken());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    @Operation(summary = "Verify OTP", description = "Public. Verifies the OTP and returns a short-lived, single-use verificationToken for register/reset-password.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Verified", content = @Content(schema = @Schema(implementation = OtpVerificationResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid/expired code or purpose", content = @Content)
    })
    public ResponseEntity<OtpVerificationResponse> verify(
        @Valid @RequestBody VerifyOtpRequest request
    ) {
        String verificationToken = otpService.verify(
            request.phone(),
            request.purpose(),
            request.code(),
            request.inviteToken()
        );

        OtpVerificationResponse response = new OtpVerificationResponse(
            verificationToken,
            "Phone number verified successfully."
        );

        return ResponseEntity.ok(response);
    }
}
