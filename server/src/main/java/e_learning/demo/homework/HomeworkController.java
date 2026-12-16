package e_learning.demo.homework;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.homework.dto.GradeHomeworkRequest;
import e_learning.demo.homework.dto.HomeworkSubmissionResponse;
import e_learning.demo.homework.dto.SubmitHomeworkRequest;
import e_learning.demo.user.Role;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class HomeworkController {
    private final HomeworkService homeworkService;

    @PostMapping("/lessons/{lessonId}/homework")
    public ResponseEntity<HomeworkSubmissionResponse> submit(
            @AuthenticationPrincipal String phone,
            @PathVariable String lessonId,
            @Valid @RequestBody SubmitHomeworkRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(homeworkService.submit(phone, lessonId, request));
    }

    @GetMapping("/lessons/{lessonId}/homework/me")
    public ResponseEntity<HomeworkSubmissionResponse> getMySubmission(
            @AuthenticationPrincipal String phone,
            @PathVariable String lessonId) {
        return ResponseEntity.ok(homeworkService.getMySubmission(phone, lessonId));
    }

    @DeleteMapping("/lessons/{lessonId}/homework/me")
    public ResponseEntity<Void> deleteMySubmission(
            @AuthenticationPrincipal String phone,
            @PathVariable String lessonId) {
        homeworkService.deleteMySubmission(phone, lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/homework/me")
    public ResponseEntity<List<HomeworkSubmissionResponse>> listMySubmissions(
            @AuthenticationPrincipal String phone) {
        return ResponseEntity.ok(homeworkService.listMySubmissions(phone));
    }

    @GetMapping("/courses/{courseId}/homework/submissions")
    public ResponseEntity<List<HomeworkSubmissionResponse>> listCourseSubmissions(
            @CurrentUser AuthenticatedUser currentUser,
            @PathVariable String courseId) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(homeworkService.listCourseSubmissions(courseId));
    }

    @GetMapping("/homework/submissions")
    public ResponseEntity<List<HomeworkSubmissionResponse>> listAllSubmissions(
            @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(homeworkService.listAllSubmissions());
    }

    @PatchMapping("/homework/submissions/{submissionId}")
    public ResponseEntity<HomeworkSubmissionResponse> grade(
            @CurrentUser AuthenticatedUser currentUser,
            @PathVariable Long submissionId,
            @Valid @RequestBody GradeHomeworkRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(homeworkService.grade(submissionId, request));
    }
}
