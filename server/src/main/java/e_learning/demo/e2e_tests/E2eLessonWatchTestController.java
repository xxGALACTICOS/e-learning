package e_learning.demo.e2e_tests;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.Lesson.dtos.LessonResponse;
import e_learning.demo.Lesson.dtos.LessonWatchResponse;

@RestController
@RequestMapping("/api/v1/e2e/courses/{courseId}/lessons")
public class E2eLessonWatchTestController {

    private final E2eTestService e2eTestService;

    public E2eLessonWatchTestController(E2eTestService e2eTestService) {
        this.e2eTestService = e2eTestService;
    }

    @GetMapping
    public ResponseEntity<List<LessonResponse>> list(@PathVariable String courseId) {
        List<LessonResponse> lessons = this.e2eTestService.getLessons(courseId).stream()
                .map(LessonResponse::from)
                .toList();
        return ResponseEntity.ok(lessons);
    }

    @GetMapping("/{lessonId}")
    public ResponseEntity<LessonDetailResponse> get(@PathVariable String courseId, @PathVariable String lessonId) {
        return ResponseEntity.ok(this.e2eTestService.getLesson(courseId, lessonId));
    }

    /** No-auth watch URL (bypasses enrollment) for e2e logic testing. */
    @GetMapping("/{lessonId}/watch")
    public ResponseEntity<LessonWatchResponse> watch(@PathVariable String courseId, @PathVariable String lessonId) {
        return ResponseEntity.ok(this.e2eTestService.watch(courseId, lessonId));
    }
}
