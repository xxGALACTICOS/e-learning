package e_learning.demo.dashboard;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Quiz.Question;
import e_learning.demo.Lesson.Types.Quiz.Quiz;
import e_learning.demo.Lesson.Types.Quiz.QuizRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class StudentDashboardIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private QuizRepository quizRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    private Student student;
    private Cookie studentCookie;
    private Course course;
    private Lesson tutorialLesson;
    private Lesson quizLesson;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "9");
        while (suffix.length() < 6) {
            suffix = suffix + "5";
        }

        UserAccount user = new UserAccount();
        user.setFirstName("Hana");
        user.setLastName("Karim");
        user.setPhone("0121" + suffix + "1");
        user.setPassword(passwordEncoder.encode("StrongPass123!"));
        user.setRole(Role.STUDENT);
        user = userRepository.saveAndFlush(user);

        student = new Student();
        student.setUserAccount(user);
        student.setYear(GradeEnum.SEC_2);
        student = studentRepository.saveAndFlush(student);
        studentCookie = new Cookie(AuthCookieService.COOKIE_NAME, jwtService.generateToken(user.getId()));

        course = courseRepository.saveAndFlush(
                new Course("Dashboard Math " + suffix, "Algebra", GradeEnum.SEC_2, 200, null));
        Section section = sectionRepository.saveAndFlush(new Section("Chapter 1", 1, course));

        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://youtu.be/dQw4w9WgXcQ", null, "video/youtube"));
        tutorialLesson = lessonRepository.saveAndFlush(
                new Lesson("Linear Equations", "Lesson 1", LessonType.TUTORIAL, section, 1, tutorial.getId(), course));

        Quiz quiz = quizRepository.saveAndFlush(new Quiz(List.of(
                new Question("2 + 2 = ?", List.of("3", "4"), "4"),
                new Question("5 * 3 = ?", List.of("15", "20"), "15")
        )));
        quizLesson = lessonRepository.saveAndFlush(
                new Lesson("Chapter 1 Quiz", "Quiz 1", LessonType.QUIZ, section, 2, quiz.getId(), course));
    }

    @Test
    void returnsEmptyDashboardAndQuizResultsWhenStudentHasNoEnrollments() throws Exception {
        mockMvc.perform(get("/api/v1/students/me").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Hana"))
                .andExpect(jsonPath("$.year").value("SEC_2"));

        mockMvc.perform(get("/api/v1/students/me/dashboard").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCourses").value(0))
                .andExpect(jsonPath("$.overallProgress").value(0.0))
                .andExpect(jsonPath("$.completedQuizzes").value(0))
                .andExpect(jsonPath("$.courses.length()").value(0));

        mockMvc.perform(get("/api/v1/students/me/quiz-results").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void reflectsRealLessonCompletionAndQuizSubmissionOnDashboardAndQuizResults() throws Exception {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollmentRepository.saveAndFlush(enrollment);

        // Complete the tutorial lesson (1 of 2 lessons = 50%)
        mockMvc.perform(put("/api/v1/lessons/{id}/complete", tutorialLesson.getId()).cookie(studentCookie))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/students/me/dashboard").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCourses").value(1))
                .andExpect(jsonPath("$.overallProgress").value(50.0))
                .andExpect(jsonPath("$.courses[0].completedLessons").value(1))
                .andExpect(jsonPath("$.courses[0].totalLessons").value(2))
                .andExpect(jsonPath("$.courses[0].completedQuizzes").value(0));

        // Submit the quiz (1 of 2 correct = 50%, completes lesson 2 -> 100% progress)
        mockMvc.perform(post("/api/v1/lessons/{id}/quiz/submit", quizLesson.getId())
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answers":["4","20"]}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.score").value(1))
                .andExpect(jsonPath("$.totalQuestions").value(2));

        mockMvc.perform(get("/api/v1/students/me/dashboard").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallProgress").value(100.0))
                .andExpect(jsonPath("$.completedQuizzes").value(1))
                .andExpect(jsonPath("$.courses[0].completedLessons").value(2))
                .andExpect(jsonPath("$.courses[0].averageGrade").value(50.0));

        mockMvc.perform(get("/api/v1/students/me/quiz-results").cookie(studentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].courseId").value(course.getId()))
                .andExpect(jsonPath("$[0].courseName").value(course.getName()))
                .andExpect(jsonPath("$[0].lessonId").value(quizLesson.getId()))
                .andExpect(jsonPath("$[0].lessonName").value("Chapter 1 Quiz"))
                .andExpect(jsonPath("$[0].score").value(1))
                .andExpect(jsonPath("$[0].totalQuestions").value(2))
                .andExpect(jsonPath("$[0].percentage").value(50.0));
    }
}
