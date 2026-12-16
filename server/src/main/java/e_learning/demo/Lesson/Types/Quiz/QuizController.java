package e_learning.demo.Lesson.Types.Quiz;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.Types.Quiz.dto.CreateQuizRequest;
import e_learning.demo.Lesson.Types.Quiz.dto.UpdateQuizRequest;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizMaterialResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/quizzes")
@Tag(name = "Quizzes", description = "Quiz creation and quiz-taking endpoints.")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    @PostMapping
    @Operation(summary = "Create a quiz lesson",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Creates a QUIZ lesson with questions (optionally including imageObjectKey per question).",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Quiz created", content = @Content(schema = @Schema(implementation = QuizMaterialResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course not found", content = @Content)
    })
    public ResponseEntity<QuizMaterialResponse> createQuiz(
            @Parameter(description = "Course ID", required = true) @PathVariable String courseId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody CreateQuizRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        QuizMaterialResponse response = this.quizService.createQuiz(courseId, request);
        return ResponseEntity
                .created(URI.create("/api/v1/courses/" + courseId + "/lessons/" + response.lessonId()))
                .body(response);
    }

    @GetMapping("/{lessonId}")
    @Operation(summary = "Get a quiz lesson with answer key",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Returns quiz questions including correct answers for editing.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Quiz loaded", content = @Content(schema = @Schema(implementation = QuizMaterialResponse.class))),
            @ApiResponse(responseCode = "400", description = "Lesson is not a quiz", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course/lesson/quiz not found", content = @Content)
    })
    public ResponseEntity<QuizMaterialResponse> getQuiz(
            @Parameter(description = "Course ID", required = true) @PathVariable String courseId,
            @Parameter(description = "Quiz lesson ID", required = true) @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.quizService.getQuiz(courseId, lessonId));
    }

    @PatchMapping("/{lessonId}")
    @Operation(summary = "Update a quiz lesson",
            description = "Protected: ADMIN or TEACHER (cookieAuth). Updates quiz questions and/or lesson metadata.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Quiz updated", content = @Content(schema = @Schema(implementation = QuizMaterialResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN/TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Course/lesson/quiz not found", content = @Content)
    })
    public ResponseEntity<QuizMaterialResponse> updateQuiz(
            @Parameter(description = "Course ID", required = true) @PathVariable String courseId,
            @Parameter(description = "Quiz lesson ID", required = true) @PathVariable String lessonId,
            @Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody UpdateQuizRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(this.quizService.updateQuiz(courseId, lessonId, request));
    }
}
