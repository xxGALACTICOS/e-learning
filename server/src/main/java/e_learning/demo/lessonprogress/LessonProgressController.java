package e_learning.demo.lessonprogress;

import e_learning.demo.lessonprogress.dto.CourseProgressResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class LessonProgressController {
    private final LessonProgressService progressService;

    @PutMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<Void> completeLesson(@AuthenticationPrincipal String phone,
                                               @PathVariable String lessonId) {
        progressService.completeLesson(phone, lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/courses/{courseId}/progress")
    public CourseProgressResponse getCourseProgress(@AuthenticationPrincipal String phone,
                                                     @PathVariable String courseId) {
        return progressService.getCourseProgress(phone, courseId);
    }
}
