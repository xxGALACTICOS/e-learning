package e_learning.demo.admin;

import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @PostMapping("/teachers")
    public ResponseEntity<CreateTeacherResponse> createTeacher(
            @Valid @RequestBody CreateTeacherRequest request,
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createTeacher(request, Long.valueOf(principal)));
    }
}
