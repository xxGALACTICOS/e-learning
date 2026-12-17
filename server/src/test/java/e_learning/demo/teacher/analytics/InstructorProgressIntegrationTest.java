package e_learning.demo.teacher.analytics;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Homework.Homework;
import e_learning.demo.Lesson.Types.Homework.HomeworkRepository;
import e_learning.demo.Lesson.Types.Quiz.Question;
import e_learning.demo.Lesson.Types.Quiz.Quiz;
import e_learning.demo.Lesson.Types.Quiz.QuizRepository;
import e_learning.demo.Lesson.Types.Quiz.QuizResult;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.homeworksubmission.HomeworkSubmission;
import e_learning.demo.homeworksubmission.HomeworkSubmissionRepository;
import e_learning.demo.homeworksubmission.HomeworkSubmissionStatus;
import e_learning.demo.lessonprogress.LessonProgress;
import e_learning.demo.lessonprogress.LessonProgressRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class InstructorProgressIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private QuizRepository quizRepository;
    @Autowired private HomeworkRepository homeworkRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private LessonProgressRepository lessonProgressRepository;
    @Autowired private QuizResultRepository quizResultRepository;
    @Autowired private HomeworkSubmissionRepository homeworkSubmissionRepository;

    private Cookie teacherACookie;
    private Cookie teacherBCookie;
    private Cookie studentCookie;
    private Course courseA;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "8");
        while (suffix.length() < 6) {
            suffix = suffix + "4";
        }

        Teacher teacherA = createApprovedTeacher("Rania", "Analytics", "0171" + suffix + "1", SubjectEnum.MATHEMATICS);
        teacherACookie = authCookie(teacherA.getUserAccount());

        Teacher teacherB = createApprovedTeacher("Omar", "Isolated", "0172" + suffix + "2", SubjectEnum.SCIENCE);
        teacherBCookie = authCookie(teacherB.getUserAccount());

        Student highStudent = createStudent("Salma", "HighPerformer", "0173" + suffix + "3");
        studentCookie = authCookie(highStudent.getUserAccount());

        Student atRiskStudent = createStudent("Karim", "AtRisk", "0174" + suffix + "4");

        courseA = new Course("Analytics Course " + suffix, "Desc", GradeEnum.SEC_3, 300, null);
        courseA.setTeacher(teacherA);
        courseA = courseRepository.saveAndFlush(courseA);

        Section section = sectionRepository.saveAndFlush(new Section("Week 1", 1, courseA));
        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://youtu.be/dQw4w9WgXcQ", null, "video/youtube"));
        Lesson videoLesson = lessonRepository.saveAndFlush(
                new Lesson("Video 1", "Desc", LessonType.TUTORIAL, section, 1, tutorial.getId(), courseA));

        Quiz quiz = quizRepository.saveAndFlush(
                new Quiz(List.of(
                        new Question("Q1", List.of("A", "B"), "A"),
                        new Question("Q2", List.of("A", "B"), "B"))));
        Lesson quizLesson = lessonRepository.saveAndFlush(
                new Lesson("Quiz 1", "Desc", LessonType.QUIZ, section, 2, quiz.getId(), courseA));

        Homework hw = homeworkRepository.saveAndFlush(
                new Homework("courses/" + courseA.getId() + "/sheet.pdf", "https://example.com/sheet.pdf", 512L, "application/pdf"));
        Lesson hwLesson = lessonRepository.saveAndFlush(
                new Lesson("Homework 1", "Desc", LessonType.HOMEWORK, section, 3, hw.getId(), courseA));

        // Enroll both students
        Enrollment eHigh = new Enrollment();
        eHigh.setStudent(highStudent);
        eHigh.setCourse(courseA);
        enrollmentRepository.saveAndFlush(eHigh);

        Enrollment eRisk = new Enrollment();
        eRisk.setStudent(atRiskStudent);
        eRisk.setCourse(courseA);
        enrollmentRepository.saveAndFlush(eRisk);

        // Salma: completes all 3 lessons (100%), scores 2/2 (100%) on quiz, submits 1 pending homework -> HIGH
        completeLesson(highStudent, videoLesson);
        completeLesson(highStudent, quizLesson);
        completeLesson(highStudent, hwLesson);

        QuizResult highQuiz = new QuizResult();
        highQuiz.setStudent(highStudent);
        highQuiz.setLesson(quizLesson);
        highQuiz.setScore(2);
        highQuiz.setTotalQuestions(2);
        quizResultRepository.saveAndFlush(highQuiz);

        HomeworkSubmission sub = new HomeworkSubmission();
        sub.setStudent(highStudent);
        sub.setLesson(hwLesson);
        sub.setCourse(courseA);
        sub.setFileName("salma.pdf");
        sub.setContentType("application/pdf");
        sub.setSizeBytes(120L);
        sub.setStorageKey("fake/salma.pdf");
        sub.setStatus(HomeworkSubmissionStatus.SUBMITTED);
        homeworkSubmissionRepository.saveAndFlush(sub);

        // Karim: 0 completed lessons (0%), quiz score 0/2 (0%) -> AT_RISK
        QuizResult lowQuiz = new QuizResult();
        lowQuiz.setStudent(atRiskStudent);
        lowQuiz.setLesson(quizLesson);
        lowQuiz.setScore(0);
        lowQuiz.setTotalQuestions(2);
        quizResultRepository.saveAndFlush(lowQuiz);
    }

    @Test
    void returnsRealCourseSummariesStudentProgressAndSupportsFilteringAndPagination() throws Exception {
        // Student role is forbidden
        mockMvc.perform(get("/api/v1/instructor/progress").cookie(studentCookie))
                .andExpect(status().isForbidden());

        // Teacher B sees empty metrics and cannot query Teacher A's course
        mockMvc.perform(get("/api/v1/instructor/progress").cookie(teacherBCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEnrollments").value(0))
                .andExpect(jsonPath("$.students.length()").value(0));

        mockMvc.perform(get("/api/v1/instructor/progress")
                        .param("courseId", courseA.getId())
                        .cookie(teacherBCookie))
                .andExpect(status().isForbidden());

        // Teacher A sees real KPIs, course summary, and both students
        mockMvc.perform(get("/api/v1/instructor/progress").cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEnrollments").value(2))
                .andExpect(jsonPath("$.averageCompletion").value(50))
                .andExpect(jsonPath("$.averageQuizScore").value(50.0))
                .andExpect(jsonPath("$.atRiskCount").value(1))
                .andExpect(jsonPath("$.courseSummaries.length()").value(1))
                .andExpect(jsonPath("$.courseSummaries[0].studentCount").value(2))
                .andExpect(jsonPath("$.courseSummaries[0].totalLessons").value(3))
                .andExpect(jsonPath("$.courseSummaries[0].pendingHomeworks").value(1))
                .andExpect(jsonPath("$.students.length()").value(2));

        // Filter by AT_RISK engagement
        mockMvc.perform(get("/api/v1/instructor/progress")
                        .param("engagement", "AT_RISK")
                        .cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalFilteredStudents").value(1))
                .andExpect(jsonPath("$.students[0].studentName").value("Karim AtRisk"))
                .andExpect(jsonPath("$.students[0].engagement").value("AT_RISK"))
                .andExpect(jsonPath("$.students[0].completionPercent").value(0));

        // Search + pagination (size=1)
        mockMvc.perform(get("/api/v1/instructor/progress")
                        .param("search", "Salma")
                        .param("page", "0")
                        .param("size", "1")
                        .cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalFilteredStudents").value(1))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.students[0].studentName").value("Salma HighPerformer"))
                .andExpect(jsonPath("$.students[0].engagement").value("HIGH"))
                .andExpect(jsonPath("$.students[0].homeworkPendingCount").value(1));
    }

    private void completeLesson(Student student, Lesson lesson) {
        LessonProgress progress = new LessonProgress();
        progress.setStudent(student);
        progress.setLesson(lesson);
        progress.setCompletedAt(LocalDateTime.now());
        lessonProgressRepository.saveAndFlush(progress);
    }

    private Teacher createApprovedTeacher(String first, String last, String phone, SubjectEnum subject) {
        UserAccount user = saveAccount(first, last, phone, Role.TEACHER);
        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(subject);
        teacher.setStatus(TeacherStatus.APPROVED);
        return teacherRepository.saveAndFlush(teacher);
    }

    private Student createStudent(String first, String last, String phone) {
        UserAccount user = saveAccount(first, last, phone, Role.STUDENT);
        Student student = new Student();
        student.setUserAccount(user);
        student.setYear(GradeEnum.SEC_3);
        return studentRepository.saveAndFlush(student);
    }

    private UserAccount saveAccount(String first, String last, String phone, Role role) {
        UserAccount user = new UserAccount();
        user.setFirstName(first);
        user.setLastName(last);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode("StrongPass123!"));
        user.setRole(role);
        return userRepository.saveAndFlush(user);
    }

    private Cookie authCookie(UserAccount user) {
        return new Cookie(AuthCookieService.COOKIE_NAME, jwtService.generateToken(user.getId()));
    }
}
