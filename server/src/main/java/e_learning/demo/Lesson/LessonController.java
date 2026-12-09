package e_learning.demo.Lesson;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.dtos.CreateLessonFromUploadRequest;
import e_learning.demo.Lesson.dtos.LessonResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/lessons")
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @PostMapping
    public ResponseEntity<LessonResponse> createLesson(
            @PathVariable String courseId,
            @Valid @RequestBody CreateLessonFromUploadRequest request) {
        Lesson lesson = this.lessonService.createLessonFromUpload(courseId, request);

        return ResponseEntity
                .created(URI.create("/api/v1/courses/" + courseId + "/lessons/" + lesson.getId()))
                .body(LessonResponse.from(lesson));
    }
}
