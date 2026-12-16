package e_learning.demo.Lesson.Types.Quiz;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Quiz.dto.CreateQuizRequest;
import e_learning.demo.Lesson.Types.Quiz.dto.QuizMaterialResponse;
import e_learning.demo.Lesson.Types.Quiz.dto.UpdateQuizRequest;
import e_learning.demo.common.BadRequestException;
import jakarta.persistence.EntityNotFoundException;

@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;

    public QuizService(QuizRepository quizRepository, LessonRepository lessonRepository, CourseRepository courseRepository) {
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
    }

    @Transactional
    public QuizMaterialResponse createQuiz(String courseId, CreateQuizRequest request) {
        Course course = this.courseRepository.findByIdAndDeletedAtIsNull(courseId)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + courseId));

        List<Question> questions = toQuestions(request.questions());

        Quiz quiz = this.quizRepository.save(new Quiz(questions));

        Lesson lesson = new Lesson(
                request.name(),
                request.description(),
                LessonType.QUIZ,
                request.sectionName(),
                request.position(),
                quiz.getId(),
                course);
        Lesson savedLesson = this.lessonRepository.save(lesson);
        savedLesson.setCourseId(course.getId());

        return new QuizMaterialResponse(quiz.getId(), savedLesson.getId(), courseId, savedLesson.getName(), quiz.getQuestions());
    }

    @Transactional(readOnly = true)
    public QuizMaterialResponse getQuiz(String courseId, String lessonId) {
        if (!this.courseRepository.existsByIdAndDeletedAtIsNull(courseId)) {
            throw new EntityNotFoundException("Course not found: " + courseId);
        }
        Lesson lesson = this.lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + lessonId));
        if (lesson.getType() != LessonType.QUIZ || !StringUtils.hasText(lesson.getMaterialId())) {
            throw new BadRequestException("Lesson is not a quiz.");
        }
        Quiz quiz = this.quizRepository.findById(lesson.getMaterialId())
                .orElseThrow(() -> new EntityNotFoundException("Quiz material not found."));
        return new QuizMaterialResponse(quiz.getId(), lesson.getId(), courseId, lesson.getName(), quiz.getQuestions());
    }

    @Transactional
    public QuizMaterialResponse updateQuiz(String courseId, String lessonId, UpdateQuizRequest request) {
        if (!this.courseRepository.existsByIdAndDeletedAtIsNull(courseId)) {
            throw new EntityNotFoundException("Course not found: " + courseId);
        }
        Lesson lesson = this.lessonRepository.findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Lesson not found: " + lessonId));
        if (lesson.getType() != LessonType.QUIZ || !StringUtils.hasText(lesson.getMaterialId())) {
            throw new BadRequestException("Lesson is not a quiz.");
        }
        Quiz quiz = this.quizRepository.findById(lesson.getMaterialId())
                .orElseThrow(() -> new EntityNotFoundException("Quiz material not found."));

        if (request.questions() != null) {
            quiz.setQuestions(toQuestions(request.questions()));
            this.quizRepository.save(quiz);
        }
        if (request.name() != null) {
            if (!StringUtils.hasText(request.name())) {
                throw new BadRequestException("name must not be blank");
            }
            lesson.setName(request.name().trim());
        }
        if (request.description() != null) {
            if (!StringUtils.hasText(request.description())) {
                throw new BadRequestException("description must not be blank");
            }
            lesson.setDescription(request.description().trim());
        }
        if (request.sectionName() != null) {
            if (!StringUtils.hasText(request.sectionName())) {
                throw new BadRequestException("sectionName must not be blank");
            }
            lesson.setSectionName(request.sectionName().trim());
        }
        if (request.position() != null) {
            if (request.position() < 1) {
                throw new BadRequestException("position must be >= 1");
            }
            lesson.setPosition(request.position());
        }
        if (request.published() != null) {
            lesson.setPublished(request.published());
        }
        Lesson savedLesson = this.lessonRepository.save(lesson);
        savedLesson.setCourseId(courseId);

        return new QuizMaterialResponse(quiz.getId(), savedLesson.getId(), courseId, savedLesson.getName(), quiz.getQuestions());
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
