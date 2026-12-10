package e_learning.demo.accesscode;

import e_learning.demo.accesscode.dto.RedeemCodeRequest;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/access-codes")
@RequiredArgsConstructor
public class AccessCodeController {
    private final AccessCodeService accessCodeService;

    @PostMapping("/redeem")
    public ResponseEntity<EnrollmentResponse> redeemCode(
            @AuthenticationPrincipal String phone,
            @Valid @RequestBody RedeemCodeRequest request) {
        EnrollmentResponse response = accessCodeService.redeemCode(
                phone, request.getCourseId(), request.getCode());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}