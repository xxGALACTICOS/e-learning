package e_learning.demo.Lesson.Types.Quiz;

import e_learning.demo.Lesson.Types.Quiz.dto.QuizResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResultResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.SubmitQuizRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/v1/lessons/{lessonId}/quiz")
@RequiredArgsConstructor
@Tag(name = "Quizzes", description = "Quiz creation and quiz-taking endpoints.")
public class QuizResultController {
    private final QuizResultService quizResultService;

    @GetMapping
    @Operation(summary = "Get quiz (for taking)",
            description = "Protected: STUDENT (cookieAuth). Returns quiz questions for an enrolled student (no correct answers).",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Quiz", content = @Content(schema = @Schema(implementation = QuizResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT / not enrolled", content = @Content),
            @ApiResponse(responseCode = "404", description = "Lesson/quiz not found", content = @Content)
    })
    public QuizResponse getQuiz(@AuthenticationPrincipal String phone, @PathVariable String lessonId) {
        return quizResultService.getQuiz(phone, lessonId);
    }

    @PostMapping("/submit")
    @Operation(summary = "Submit quiz answers",
            description = "Protected: STUDENT (cookieAuth). Submits answers, grades, stores result, and marks quiz lesson complete.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Result", content = @Content(schema = @Schema(implementation = QuizResultResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid answers", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT / not enrolled", content = @Content),
            @ApiResponse(responseCode = "404", description = "Lesson/quiz not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Already submitted", content = @Content)
    })
    public ResponseEntity<QuizResultResponse> submitQuiz(@AuthenticationPrincipal String phone,
            @PathVariable String lessonId, @Valid @RequestBody SubmitQuizRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quizResultService.submitQuiz(phone, lessonId, request.getAnswers()));
    }

    @GetMapping("/results")
    @Operation(summary = "Get my quiz result",
            description = "Protected: STUDENT (cookieAuth). Returns the authenticated student's result for this quiz.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Result", content = @Content(schema = @Schema(implementation = QuizResultResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not STUDENT / not enrolled", content = @Content),
            @ApiResponse(responseCode = "404", description = "Result/lesson not found", content = @Content)
    })
    public QuizResultResponse getResults(@AuthenticationPrincipal String phone, @PathVariable String lessonId) {
        return quizResultService.getResults(phone, lessonId);
    }
}
