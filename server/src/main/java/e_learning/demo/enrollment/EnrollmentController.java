package e_learning.demo.enrollment;

import e_learning.demo.enrollment.dto.EnrollmentResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/enrollments")
@RequiredArgsConstructor
public class EnrollmentController {
    private final EnrollmentService enrollmentService;

    @GetMapping("/me")
    public List<EnrollmentResponse> getMyEnrollments(@AuthenticationPrincipal String phone) {
        return enrollmentService.getMyEnrollments(phone);
    }
}
