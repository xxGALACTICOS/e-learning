package e_learning.demo.lessonprogress;

import e_learning.demo.lessonprogress.dto.CourseProgressResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Lesson Progress", description = "Student lesson completion/progress endpoints.")
public class LessonProgressController {
    private final LessonProgressService progressService;

    @PutMapping("/lessons/{lessonId}/complete")
    @Operation(summary = "Mark a lesson complete",
            description = "Protected: STUDENT (cookieAuth). Marks a non-quiz lesson as completed (enrolled students only). Quiz lessons are completed by submitting the quiz.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Marked complete"),
            @ApiResponse(responseCode = "400", description = "Lesson is a quiz (submit quiz instead)", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT / not enrolled", content = @Content),
            @ApiResponse(responseCode = "404", description = "Lesson/student not found", content = @Content)
    })
    public ResponseEntity<Void> completeLesson(@AuthenticationPrincipal String phone,
                                               @PathVariable String lessonId) {
        progressService.completeLesson(phone, lessonId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/courses/{courseId}/progress")
    @Operation(summary = "Get my course progress",
            description = "Protected: STUDENT (cookieAuth). Returns progress for the authenticated student in a course.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Progress", content = @Content(schema = @Schema(implementation = CourseProgressResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT / not enrolled", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course/student not found", content = @Content)
    })
    public CourseProgressResponse getCourseProgress(@AuthenticationPrincipal String phone,
                                                     @PathVariable String courseId) {
        return progressService.getCourseProgress(phone, courseId);
    }
}
