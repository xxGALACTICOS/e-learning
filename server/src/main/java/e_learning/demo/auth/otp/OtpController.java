package e_learning.demo.auth.otp;

import e_learning.demo.auth.otp.dto.OtpResponse;
import e_learning.demo.auth.otp.dto.OtpVerificationResponse;
import e_learning.demo.auth.otp.dto.SendOtpRequest;
import e_learning.demo.auth.otp.dto.VerifyOtpRequest;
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
public class OtpController {

    private final OtpService otpService;

    @PostMapping("/send")
    public ResponseEntity<OtpResponse> send(@Valid @RequestBody SendOtpRequest request) {
        OtpResponse response = otpService.send(request.phone(), request.purpose());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    public ResponseEntity<OtpVerificationResponse> verify(
        @Valid @RequestBody VerifyOtpRequest request
    ) {
        String verificationToken = otpService.verify(
            request.phone(),
            request.purpose(),
            request.code()
        );

        OtpVerificationResponse response = new OtpVerificationResponse(
            verificationToken,
            "Phone number verified successfully."
        );

        return ResponseEntity.ok(response);
    }
}
