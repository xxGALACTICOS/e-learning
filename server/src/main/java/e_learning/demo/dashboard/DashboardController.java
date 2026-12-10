package e_learning.demo.dashboard;

import e_learning.demo.dashboard.dto.DashboardResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
public class DashboardController {
    private final DashboardService dashboardService;

    @GetMapping("/me/dashboard")
    public DashboardResponse getDashboard(@AuthenticationPrincipal String phone) {
        return dashboardService.getDashboard(phone);
    }
}