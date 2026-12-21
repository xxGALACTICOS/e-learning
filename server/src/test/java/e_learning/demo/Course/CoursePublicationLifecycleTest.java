package e_learning.demo.Course;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.accesscode.AccessCodeService;
import e_learning.demo.admin.Admin;
import e_learning.demo.admin.AdminRepository;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.servlet.http.Cookie;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CoursePublicationLifecycleTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private AccessCodeService accessCodeService;

    private Teacher teacherA;
    private Cookie teacherACookie;
    private Cookie teacherBCookie;
    private Cookie adminCookie;
    private Cookie enrolledStudentCookie;
    private Cookie otherStudentCookie;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "5");
        while (suffix.length() < 6) {
            suffix = suffix + "1";
        }

        UserAccount adminUser = saveAccount("Admin", "Pub", "0191" + suffix + "1", Role.ADMIN);
        Admin admin = new Admin();
        admin.setUserAccount(adminUser);
        adminRepository.saveAndFlush(admin);
        adminCookie = authCookie(adminUser);

        teacherA = createApprovedTeacher("Mona", "Author", "0192" + suffix + "2", SubjectEnum.MATHEMATICS);
        teacherACookie = authCookie(teacherA.getUserAccount());

        Teacher teacherB = createApprovedTeacher("Tarek", "Other", "0193" + suffix + "3", SubjectEnum.SCIENCE);
        teacherBCookie = authCookie(teacherB.getUserAccount());

        Student enrolled = createStudent("Ali", "Enrolled", "0194" + suffix + "4");
        enrolledStudentCookie = authCookie(enrolled.getUserAccount());

        Student other = createStudent("Dina", "New", "0195" + suffix + "5");
        otherStudentCookie = authCookie(other.getUserAccount());
    }

    @Test
    void enforcesDraftPublishedArchivedLifecycleVisibilityOwnershipAndEnrollmentRules() throws Exception {
        // 1. Newly created course starts as DRAFT
        String createBody = mockMvc.perform(post("/api/v1/courses")
                        .cookie(teacherACookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Lifecycle Course %s",
                                  "description": "Testing publication states",
                                  "grade": "SEC_3",
                                  "price": 220,
                                  "subject": "Mathematics"
                                }
                                """.formatted(UUID.randomUUID().toString().substring(0, 6))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode created = objectMapper.readTree(createBody);
        String courseId = created.get("id").asText();
        Course course = courseRepository.findById(courseId).orElseThrow();
        Section section = sectionRepository.saveAndFlush(new Section("Week 1", 1, course));
        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://youtu.be/dQw4w9WgXcQ", null, "video/youtube"));
        Lesson lesson = lessonRepository.saveAndFlush(
                new Lesson("Intro", "Desc", LessonType.TUTORIAL, section, 1, tutorial.getId(), course));

        var batch = accessCodeService.generateCodes(courseId, 2);
        String code1 = batch.codes().get(0).code();
        String code2 = batch.codes().get(1).code();

        // 2. DRAFT course is hidden from public catalog & teacher public profile, and blocks enrollment
        mockMvc.perform(get("/api/v1/catalog/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseId).doesNotExist());
        mockMvc.perform(get("/api/v1/catalog/courses/{id}", courseId))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/teachers/{id}", teacherA.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.id == '%s')]", courseId).doesNotExist());
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(enrolledStudentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(courseId, code1)))
                .andExpect(status().isBadRequest());

        // 3. Another teacher cannot publish Teacher A's course (403)
        mockMvc.perform(patch("/api/v1/courses/{id}/status", courseId)
                        .cookie(teacherBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isForbidden());

        // 4. Owning teacher publishes the course -> visible in public catalog & teacher page, enrollable
        mockMvc.perform(patch("/api/v1/courses/{id}/status", courseId)
                        .cookie(teacherACookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mockMvc.perform(get("/api/v1/catalog/courses/{id}", courseId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
        mockMvc.perform(get("/api/v1/teachers/{id}", teacherA.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.id == '%s')]", courseId).exists());

        // Student 1 enrolls while PUBLISHED
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(enrolledStudentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(courseId, code1)))
                .andExpect(status().isCreated());

        // 5. Admin (or owning teacher) archives the course
        mockMvc.perform(patch("/api/v1/courses/{id}/status", courseId)
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ARCHIVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));

        // 6. ARCHIVED course is hidden from public catalog & blocks NEW enrollments
        mockMvc.perform(get("/api/v1/catalog/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == '%s')]", courseId).doesNotExist());
        mockMvc.perform(get("/api/v1/catalog/courses/{id}", courseId))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(otherStudentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(courseId, code2)))
                .andExpect(status().isBadRequest());

        // 7. Already-enrolled Student 1 RETAINS access to course detail and watch endpoint
        mockMvc.perform(get("/api/v1/catalog/courses/{id}", courseId)
                        .cookie(enrolledStudentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/watch", courseId, lesson.getId())
                        .cookie(enrolledStudentCookie))
                .andExpect(status().isOk());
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
