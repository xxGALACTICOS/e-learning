package e_learning.demo.enrollment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.accesscode.AccessCode;
import e_learning.demo.accesscode.AccessCodeRepository;
import e_learning.demo.accesscode.AccessCodeService;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import java.time.LocalDateTime;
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
class EnrollmentAndAccessCodeIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private AccessCodeService accessCodeService;
    @Autowired private AccessCodeRepository accessCodeRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    private Cookie student1Cookie;
    private Cookie student2Cookie;
    private Student student1;
    private Course course1;
    private Course course2;
    private Lesson lesson1;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "8");
        while (suffix.length() < 6) {
            suffix = suffix + "4";
        }

        student1 = createStudent("Nour", "Hassan", "0111" + suffix + "1");
        student1Cookie = authCookie(student1.getUserAccount());
        Student student2 = createStudent("Youssef", "Adel", "0112" + suffix + "2");
        student2Cookie = authCookie(student2.getUserAccount());

        Course c1 = new Course("Enrollment Course 1 " + suffix, "Desc 1", GradeEnum.SEC_3, 400, null);
        c1.setStatus(CourseStatus.PUBLISHED);
        course1 = courseRepository.saveAndFlush(c1);
        Course c2 = new Course("Enrollment Course 2 " + suffix, "Desc 2", GradeEnum.SEC_3, 350, null);
        c2.setStatus(CourseStatus.PUBLISHED);
        course2 = courseRepository.saveAndFlush(c2);

        Section section = sectionRepository.saveAndFlush(new Section("Unit 1", 1, course1));
        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://youtu.be/dQw4w9WgXcQ", null, "video/youtube"));
        lesson1 = lessonRepository.saveAndFlush(
                new Lesson("Lesson 1", "First lesson", LessonType.TUTORIAL, section, 1, tutorial.getId(), course1));
    }

    @Test
    void redeemCodeEnrollsStudentAndUnlocksPaidMaterial() throws Exception {
        var batch = accessCodeService.generateCodes(course1.getId(), 2);
        String rawCode = batch.codes().get(0).code();
        String secondCode = batch.codes().get(1).code();

        // Before redemption: not enrolled and cannot watch
        mockMvc.perform(get("/api/v1/enrollments/me").cookie(student1Cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/watch", course1.getId(), lesson1.getId())
                        .cookie(student1Cookie))
                .andExpect(status().isForbidden());

        // Redeem with lowercase and dashes to verify normalization
        String formatted = rawCode.substring(0, 4).toLowerCase() + "-" + rawCode.substring(4);
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student1Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(course1.getId(), formatted)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.courseId").value(course1.getId()))
                .andExpect(jsonPath("$.courseName").value(course1.getName()));

        // Now appears in /api/v1/enrollments/me and unlocks /watch
        mockMvc.perform(get("/api/v1/enrollments/me").cookie(student1Cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].courseId").value(course1.getId()));
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/watch", course1.getId(), lesson1.getId())
                        .cookie(student1Cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("https://youtu.be/dQw4w9WgXcQ"));

        // Re-redeeming same code by another student fails with 409
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student2Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(course1.getId(), rawCode)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Access code has already been redeemed."));

        // Already-enrolled student attempting a second valid code fails with 409 and does NOT duplicate enrollment
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student1Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(course1.getId(), secondCode)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Student is already enrolled in this course."));

        assertThat(enrollmentRepository.findAllByStudent_Id(student1.getId())).hasSize(1);
    }

    @Test
    void rejectsInvalidWrongCourseAndExpiredCodes() throws Exception {
        // Invalid code -> 404
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student1Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"DOESNOTEXIST"}
                                """.formatted(course1.getId())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Invalid access code."));

        // Wrong course -> 400
        String course2Code = accessCodeService.generateCodes(course2.getId(), 1).codes().get(0).code();
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student1Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(course1.getId(), course2Code)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Access code does not belong to this course."));

        // Expired code -> 400
        String expiredCode = accessCodeService.generateCodes(course1.getId(), 1).codes().get(0).code();
        AccessCode entity = accessCodeRepository
                .findByCode(AccessCodeService.normalizeCode(expiredCode))
                .orElseThrow();
        entity.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        accessCodeRepository.saveAndFlush(entity);

        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(student1Cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseId":"%s","code":"%s"}
                                """.formatted(course1.getId(), expiredCode)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Access code has expired."));
    }

    private Student createStudent(String first, String last, String phone) {
        UserAccount user = new UserAccount();
        user.setFirstName(first);
        user.setLastName(last);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode("StrongPass123!"));
        user.setRole(Role.STUDENT);
        user = userRepository.saveAndFlush(user);

        Student student = new Student();
        student.setUserAccount(user);
        student.setYear(GradeEnum.SEC_3);
        return studentRepository.saveAndFlush(student);
    }

    private Cookie authCookie(UserAccount user) {
        return new Cookie(AuthCookieService.COOKIE_NAME, jwtService.generateToken(user.getId()));
    }
}
