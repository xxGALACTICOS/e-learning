package e_learning.demo.Course;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Quiz.Question;
import e_learning.demo.Lesson.Types.Quiz.Quiz;
import e_learning.demo.Lesson.Types.Quiz.QuizRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.admin.Admin;
import e_learning.demo.admin.AdminRepository;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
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
class CourseOwnershipAuthorizationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private QuizRepository quizRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    private Teacher teacherA;
    private Teacher teacherB;
    private Cookie teacherACookie;
    private Cookie teacherBCookie;
    private Cookie adminCookie;
    private Course courseA;
    private Course courseB;
    private Section sectionA;
    private Lesson videoLessonA;
    private Lesson quizLessonA;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "6");
        while (suffix.length() < 6) {
            suffix = suffix + "2";
        }

        UserAccount adminUser = saveAccount("Admin", "Root", "0151" + suffix + "1", Role.ADMIN);
        Admin admin = new Admin();
        admin.setUserAccount(adminUser);
        adminRepository.saveAndFlush(admin);
        adminCookie = authCookie(adminUser);

        teacherA = createApprovedTeacher("Mona", "Alpha", "0152" + suffix + "2", SubjectEnum.MATHEMATICS);
        teacherACookie = authCookie(teacherA.getUserAccount());

        teacherB = createApprovedTeacher("Khaled", "Beta", "0153" + suffix + "3", SubjectEnum.SCIENCE);
        teacherBCookie = authCookie(teacherB.getUserAccount());

        courseA = new Course("Teacher A Course " + suffix, "Desc A", GradeEnum.SEC_3, 250, null);
        courseA.setTeacher(teacherA);
        courseA = courseRepository.saveAndFlush(courseA);

        courseB = new Course("Teacher B Course " + suffix, "Desc B", GradeEnum.SEC_3, 250, null);
        courseB.setTeacher(teacherB);
        courseB = courseRepository.saveAndFlush(courseB);

        sectionA = sectionRepository.saveAndFlush(new Section("Section A1", 1, courseA));
        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://youtu.be/dQw4w9WgXcQ", null, "video/youtube"));
        videoLessonA = lessonRepository.saveAndFlush(
                new Lesson("Video A", "Desc", LessonType.TUTORIAL, sectionA, 1, tutorial.getId(), courseA));

        Quiz quiz = quizRepository.saveAndFlush(
                new Quiz(List.of(new Question("1+1?", List.of("1", "2"), "2"))));
        quizLessonA = lessonRepository.saveAndFlush(
                new Lesson("Quiz A", "Desc", LessonType.QUIZ, sectionA, 2, quiz.getId(), courseA));

        // Enroll one student in Course A and another in Course B
        Student studentA = createStudent("Student", "InA", "0154" + suffix + "4");
        Enrollment eA = new Enrollment();
        eA.setStudent(studentA);
        eA.setCourse(courseA);
        enrollmentRepository.saveAndFlush(eA);

        Student studentB = createStudent("Student", "InB", "0155" + suffix + "5");
        Enrollment eB = new Enrollment();
        eB.setStudent(studentB);
        eB.setCourse(courseB);
        enrollmentRepository.saveAndFlush(eB);
    }

    @Test
    void teacherSeesOnlyOwnCoursesAndCreatedCourseIsAutomaticallyOwned() throws Exception {
        // Teacher A creates a new course -> teacherId is automatically Teacher A's ID
        mockMvc.perform(post("/api/v1/courses")
                        .cookie(teacherACookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Teacher A New Course %s",
                                  "description": "Owned by A",
                                  "grade": "SEC_2",
                                  "price": 180,
                                  "subject": "Mathematics"
                                }
                                """.formatted(UUID.randomUUID().toString().substring(0, 6))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teacherId").value(teacherA.getId()));

        // Teacher A's course list excludes Teacher B's course
        mockMvc.perform(get("/api/v1/courses").cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseA.getId()).exists())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseB.getId()).doesNotExist());

        // Admin sees both courses
        mockMvc.perform(get("/api/v1/courses").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseA.getId()).exists())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseB.getId()).exists());
    }

    @Test
    void crossTeacherAccessIsRejectedAcrossCoursesSectionsLessonsQuizzesAndPreviews() throws Exception {
        // Teacher B cannot read, patch, delete, add sections, or preview Teacher A's course
        mockMvc.perform(get("/api/v1/courses/{id}", courseA.getId()).cookie(teacherBCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/courses/{id}", courseA.getId())
                        .cookie(teacherBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Hijacked"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/courses/{id}", courseA.getId()).cookie(teacherBCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/courses/{id}/sections", courseA.getId())
                        .cookie(teacherBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Unauthorized Section","position":2}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/preview", courseA.getId(), videoLessonA.getId())
                        .cookie(teacherBCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/courses/{c}/quizzes/{l}/preview", courseA.getId(), quizLessonA.getId())
                        .cookie(teacherBCookie))
                .andExpect(status().isForbidden());

        // Owning Teacher A and Admin ARE allowed
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/preview", courseA.getId(), videoLessonA.getId())
                        .cookie(teacherACookie))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/courses/{c}/quizzes/{l}/preview", courseA.getId(), quizLessonA.getId())
                        .cookie(teacherACookie))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/preview", courseA.getId(), videoLessonA.getId())
                        .cookie(adminCookie))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/v1/courses/{id}", courseA.getId())
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"price":310}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(310));
    }

    @Test
    void teacherStudentsEndpointReturnsOnlyStudentsEnrolledInOwnedCourses() throws Exception {
        mockMvc.perform(get("/api/v1/teachers/me/students").cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].courseId").value(courseA.getId()))
                .andExpect(jsonPath("$[0].lastName").value("InA"));

        mockMvc.perform(get("/api/v1/teachers/me/students").cookie(teacherBCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].courseId").value(courseB.getId()))
                .andExpect(jsonPath("$[0].lastName").value("InB"));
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
