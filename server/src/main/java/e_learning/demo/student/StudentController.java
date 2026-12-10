package e_learning.demo.student;

import e_learning.demo.student.dto.StudentResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
public class StudentController {
    private final StudentService studentService;

    @GetMapping("/me")
    public ResponseEntity<StudentResponse> getProfile(
            @AuthenticationPrincipal String phone) {
        return ResponseEntity.ok(studentService.getProfile(phone));
    }
}
