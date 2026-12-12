package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherRegisterRequest;
import e_learning.demo.teacher.dto.TeacherRegistrationResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
public class TeacherController {

    private final TeacherService teacherService;

    @PostMapping("/register")
    public ResponseEntity<TeacherRegistrationResponse> register(
            @Valid @RequestBody TeacherRegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(teacherService.register(request));
    }

    @GetMapping("/me")
    public ResponseEntity<TeacherProfileResponse> getMyProfile(
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.ok(teacherService.getProfile(Long.valueOf(principal)));
    }
}
