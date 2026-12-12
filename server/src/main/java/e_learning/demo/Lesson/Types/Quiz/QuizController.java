package e_learning.demo.Lesson.Types.Quiz;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Lesson.Types.Quiz.dto.CreateQuizRequest;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizMaterialResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/quizzes")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    @PostMapping
    public ResponseEntity<QuizMaterialResponse> createQuiz(
            @PathVariable String courseId,
            @CurrentUser AuthenticatedUser currentUser,
            @Valid @RequestBody CreateQuizRequest request) {
        currentUser.requireAnyRole(Role.ADMIN, Role.TEACHER);
        QuizMaterialResponse response = this.quizService.createQuiz(courseId, request);
        return ResponseEntity
                .created(URI.create("/api/v1/courses/" + courseId + "/lessons/" + response.lessonId()))
                .body(response);
    }
}
