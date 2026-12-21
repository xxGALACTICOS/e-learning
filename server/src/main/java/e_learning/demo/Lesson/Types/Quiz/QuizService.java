package e_learning.demo.Lesson.Types.Quiz;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Quiz.dto.CreateQuizRequest;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizMaterialResponse;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.common.BadRequestException;
import jakarta.persistence.EntityNotFoundException;

@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final LessonRepository lessonRepository;
    private final SectionRepository sectionRepository;
    private final CourseAuthorizationService courseAuthorizationService;

    public QuizService(
            QuizRepository quizRepository,
            LessonRepository lessonRepository,
            SectionRepository sectionRepository,
            CourseAuthorizationService courseAuthorizationService) {
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.sectionRepository = sectionRepository;
        this.courseAuthorizationService = courseAuthorizationService;
    }

    @Transactional
    public QuizMaterialResponse createQuiz(String courseId, CreateQuizRequest request, AuthenticatedUser actor) {
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, courseId);

        List<Question> questions = toQuestions(request.questions());

        Quiz quiz = this.quizRepository.save(new Quiz(questions));

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                LessonType.QUIZ,
                sectionRepository.findByIdAndCourse_Id(request.sectionId(), courseId)
                        .orElseThrow(() -> new EntityNotFoundException("Section not found in this course: " + request.sectionId())),
                request.position(),
                quiz.getId(),
                course);
        Lesson savedLesson = this.lessonRepository.save(lesson);
        savedLesson.setCourseId(course.getId());

        return new QuizMaterialResponse(quiz.getId(), savedLesson.getId(), courseId, savedLesson.getName(), quiz.getQuestions());
    }

    @Transactional
    public QuizMaterialResponse updateQuiz(String courseId, String lessonId, e_learning.demo.Lesson.Types.Quiz.dto.UpdateQuizRequest request, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Lesson lesson = this.lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + lessonId));
        if (lesson.getType() != LessonType.QUIZ || lesson.getMaterialId() == null) {
            throw new BadRequestException("Lesson is not a quiz");
        }
        Quiz quiz = this.quizRepository.findById(lesson.getMaterialId())
                .orElseThrow(() -> new EntityNotFoundException("Quiz material not found"));
        quiz.setQuestions(toQuestions(request.questions()));
        Quiz saved = this.quizRepository.save(quiz);
        return new QuizMaterialResponse(saved.getId(), lesson.getId(), courseId, lesson.getName(), saved.getQuestions());
    }

    @Transactional(readOnly = true)
    public QuizMaterialResponse previewQuiz(String courseId, String lessonId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Lesson lesson = this.lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + lessonId));
        if (lesson.getType() != LessonType.QUIZ || lesson.getMaterialId() == null) {
            throw new BadRequestException("Lesson is not a quiz");
        }
        Quiz quiz = this.quizRepository.findById(lesson.getMaterialId())
                .orElseThrow(() -> new EntityNotFoundException("Quiz material not found"));
        return new QuizMaterialResponse(quiz.getId(), lesson.getId(), courseId, lesson.getName(), quiz.getQuestions());
    }

    private List<Question> toQuestions(List<CreateQuizRequest.QuestionRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            throw new BadRequestException("Quiz must contain at least one question");
        }
        List<Question> questions = new ArrayList<>();
        for (int i = 0; i < requests.size(); i++) {
            CreateQuizRequest.QuestionRequest q = requests.get(i);
            List<String> choices = q.choices() == null ? List.of() : q.choices().stream().map(String::trim).toList();
            if (choices.size() < 2) {
                throw new BadRequestException("Question " + (i + 1) + " must have at least 2 choices");
            }
            if (new HashSet<>(choices).size() != choices.size()) {
                throw new BadRequestException("Question " + (i + 1) + " has duplicate choices");
            }
            String correct = q.correctAnswer().trim();
            if (!choices.contains(correct)) {
                throw new BadRequestException("Question " + (i + 1) + " correctAnswer must match one of the choices");
            }
            String imageObjectKey = StringUtils.hasText(q.imageObjectKey()) ? q.imageObjectKey().trim() : null;
            questions.add(new Question(q.question().trim(), choices, correct, imageObjectKey));
        }
        return questions;
    }
}
