package e_learning.demo.Lesson.Types.Quiz;

import e_learning.demo.Lesson.Types.Quiz.dto.QuizResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResultResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.SubmitQuizRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/v1/lessons/{lessonId}/quiz")
@RequiredArgsConstructor
public class QuizResultController {
    private final QuizResultService quizResultService;

    @GetMapping
    public QuizResponse getQuiz(@AuthenticationPrincipal String phone, @PathVariable String lessonId) {
        return quizResultService.getQuiz(phone, lessonId);
    }

    @PostMapping("/submit")
    public ResponseEntity<QuizResultResponse> submitQuiz(@AuthenticationPrincipal String phone,
            @PathVariable String lessonId, @Valid @RequestBody SubmitQuizRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quizResultService.submitQuiz(phone, lessonId, request.getAnswers()));
    }

    @GetMapping("/results")
    public QuizResultResponse getResults(@AuthenticationPrincipal String phone, @PathVariable String lessonId) {
        return quizResultService.getResults(phone, lessonId);
    }
}
