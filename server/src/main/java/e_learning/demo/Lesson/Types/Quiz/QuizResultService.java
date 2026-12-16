package e_learning.demo.Lesson.Types.Quiz;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizResultResponse;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.lessonprogress.LessonProgressService;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.config.AwsProperties;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import java.util.List;

@Service
@RequiredArgsConstructor
public class QuizResultService {
    private final QuizRepository quizRepository;
    private final QuizResultRepository resultRepository;
    private final LessonService lessonService;
    private final StudentService studentService;
    private final EnrollmentService enrollmentService;
    private final LessonProgressService progressService;
    private final AwsProperties awsProperties;

    @Transactional(readOnly = true)
    public QuizResponse getQuiz(String phone, String lessonId) {
        Lesson lesson = requireQuizLesson(phone, lessonId);
        Quiz quiz = getQuizMaterial(lesson);
        return new QuizResponse(lessonId, quiz.getQuestions().stream()
                .map(q -> new QuizResponse.QuestionResponse(q.question(), q.choices(), resolveImageUrl(q.imageObjectKey())))
                .toList());
    }

    @Transactional
    public QuizResultResponse submitQuiz(String phone, String lessonId, List<String> answers) {
        Lesson lesson = requireQuizLesson(phone, lessonId);
        Student student = getStudent(phone);
        if (resultRepository.existsByStudent_IdAndLesson_Id(student.getId(), lessonId)) {
            throw new ConflictException("You have already submitted this quiz.");
        }
        Quiz quiz = getQuizMaterial(lesson);
        List<Question> questions = quiz.getQuestions();

        if (questions.isEmpty() || answers == null || answers.size() != questions.size()) {
            throw new BadRequestException("Invalid number of answers.");
        }

        int score = 0;
        for (int i = 0; i < questions.size(); i++) {
            Question question = questions.get(i);
            String answer = answers.get(i);
            if (answer == null || !question.choices().contains(answer)) {
                throw new BadRequestException("Invalid answer at question " + (i + 1));
            }
            if (question.correctAnswer().equals(answer)) {
                score++;
            }
        }

        QuizResult result = new QuizResult();
        result.setStudent(student);
        result.setLesson(lesson);
        result.setScore(score);
        result.setTotalQuestions(questions.size());
        QuizResult saved = resultRepository.saveAndFlush(result);
        progressService.completeQuiz(phone, lessonId);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public QuizResultResponse getResults(String phone, String lessonId) {
        requireQuizLesson(phone, lessonId);
        return resultRepository
                .findByStudent_IdAndLesson_Id(getStudent(phone).getId(), lessonId)
                .map(this::toResponse)
                .orElseThrow(() -> new EntityNotFoundException("Quiz result not found."));
    }

    @Transactional(readOnly = true)
    public List<QuizResultResponse> getCourseResults(String phone, String courseId) {
        enrollmentService.requireEnrollment(phone, courseId);
        Student student = getStudent(phone);
        return resultRepository.findAllByStudent_IdAndLesson_Course_Id(student.getId(), courseId)
                .stream().map(this::toResponse).toList();
    }

    private Lesson requireQuizLesson(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        if (lesson.getType() != LessonType.QUIZ) {
            throw new BadRequestException("Lesson is not a quiz.");
        }
        return lesson;
    }

    private Quiz getQuizMaterial(Lesson lesson) {
        if (lesson.getMaterialId() == null) {
            throw new EntityNotFoundException("Quiz material not found.");
        }
        return quizRepository.findById(lesson.getMaterialId())
                .orElseThrow(() -> new EntityNotFoundException("Quiz material not found."));
    }

    private Student getStudent(String phone) {
        return studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
    }

    private QuizResultResponse toResponse(QuizResult result) {
        return new QuizResultResponse(result.getId(), result.getLesson().getId(),
                result.getScore(), result.getTotalQuestions(), result.getSubmittedAt());
    }

    private String resolveImageUrl(String objectKey) {
        if (!StringUtils.hasText(objectKey)) {
            return null;
        }
        var s3 = this.awsProperties.s3();
        if (s3 != null && StringUtils.hasText(s3.publicBaseUrl())) {
            return trimTrailingSlash(s3.publicBaseUrl()) + "/" + objectKey;
        }
        if (s3 != null && StringUtils.hasText(s3.endpoint())) {
            return trimTrailingSlash(s3.endpoint()) + "/" + s3.bucket() + "/" + objectKey;
        }
        return "https://%s.s3.%s.amazonaws.com/%s".formatted(
                s3.bucket(),
                this.awsProperties.region(),
                objectKey);
    }

    private static String trimTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
