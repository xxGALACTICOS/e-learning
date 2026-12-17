package e_learning.demo.e2e_tests;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.Lesson.dtos.LessonResponse;
import e_learning.demo.Lesson.dtos.LessonWatchResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@ConditionalOnProperty(name = "app.e2e.enabled", havingValue = "true")
@RequestMapping("/api/v1/e2e/courses/{courseId}/lessons")
@Tag(name = "E2E Test", description = "Public (no auth) test endpoints for local/e2e flows. Not for production use.")
public class E2eLessonWatchTestController {

    private final E2eTestService e2eTestService;

    public E2eLessonWatchTestController(E2eTestService e2eTestService) {
        this.e2eTestService = e2eTestService;
    }

    @GetMapping
    @Operation(summary = "[E2E] List lessons for a course", description = "Public test endpoint (no auth, bypasses enrollment).")
    public ResponseEntity<List<LessonResponse>> list(@PathVariable String courseId) {
        List<LessonResponse> lessons = this.e2eTestService.getLessons(courseId).stream()
                .map(LessonResponse::from)
                .toList();
        return ResponseEntity.ok(lessons);
    }

    @GetMapping("/{lessonId}")
    @Operation(summary = "[E2E] Get lesson details", description = "Public test endpoint (no auth).")
    public ResponseEntity<LessonDetailResponse> get(@PathVariable String courseId, @PathVariable String lessonId) {
        return ResponseEntity.ok(this.e2eTestService.getLesson(courseId, lessonId));
    }

    @GetMapping("/{lessonId}/watch")
    @Operation(summary = "[E2E] Get lesson watch URL", description = "Public test endpoint (no auth, bypasses enrollment).")
    public ResponseEntity<LessonWatchResponse> watch(@PathVariable String courseId, @PathVariable String lessonId) {
        return ResponseEntity.ok(this.e2eTestService.watch(courseId, lessonId));
    }
}
