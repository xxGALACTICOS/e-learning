package e_learning.demo.teacher;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "app.avatar.storage-dir=${java.io.tmpdir}/elearning-avatar-test")
class TeacherProfileAndPublicPageIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;

    private Teacher approvedTeacher;
    private Teacher pendingTeacher;
    private Teacher deletedTeacher;
    private Cookie teacherCookie;
    private Cookie studentCookie;
    private Course ownedCourse;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "9");
        while (suffix.length() < 6) {
            suffix = suffix + "5";
        }

        approvedTeacher = createTeacher("Hossam", "ElDin", "0181" + suffix + "1", SubjectEnum.MATHEMATICS, TeacherStatus.APPROVED, false);
        teacherCookie = authCookie(approvedTeacher.getUserAccount());

        pendingTeacher = createTeacher("Pending", "Teacher", "0182" + suffix + "2", SubjectEnum.SCIENCE, TeacherStatus.PENDING, false);
        deletedTeacher = createTeacher("Deleted", "Teacher", "0183" + suffix + "3", SubjectEnum.ENGLISH, TeacherStatus.APPROVED, true);

        UserAccount studentAccount = saveAccount("Laila", "Student", "0184" + suffix + "4", Role.STUDENT, false);
        Student student = new Student();
        student.setUserAccount(studentAccount);
        student.setYear(GradeEnum.SEC_3);
        studentRepository.saveAndFlush(student);
        studentCookie = authCookie(studentAccount);

        ownedCourse = new Course("Algebra Mastery " + suffix, "Full algebra track", GradeEnum.SEC_3, 280, null);
        ownedCourse.setTeacher(approvedTeacher);
        ownedCourse.setStatus(CourseStatus.PUBLISHED);
        ownedCourse = courseRepository.saveAndFlush(ownedCourse);
    }

    @Test
    void teacherUpdatesProfileAndUploadsAvatarAndPublicPageReflectsChangesWithoutLeakingPrivateFields() throws Exception {
        // Security checks on /api/v1/teachers/me
        mockMvc.perform(get("/api/v1/teachers/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/teachers/me").cookie(studentCookie)).andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/teachers/me")
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bio\":\"Hacked\"}"))
                .andExpect(status().isForbidden());

        // Reject unsafe URL scheme
        mockMvc.perform(patch("/api/v1/teachers/me")
                        .cookie(teacherCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"profileImageUrl\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest());

        // Persist bio, specialization, and teaching details
        mockMvc.perform(patch("/api/v1/teachers/me")
                        .cookie(teacherCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "specialization": "Pure Mathematics & Calculus",
                                  "bio": "15 years helping high school students master calculus.",
                                  "teachingDetails": [
                                    {"title": "Academic Systems", "badges": ["Egyptian Baccalaureate", "IGCSE"]},
                                    {"title": "Teaching Languages", "badges": ["Arabic", "English"]}
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.specialization").value("Pure Mathematics & Calculus"))
                .andExpect(jsonPath("$.bio").value("15 years helping high school students master calculus."))
                .andExpect(jsonPath("$.teachingDetails.length()").value(2));

        // Reject non-image avatar upload
        MockMultipartFile badAvatar = new MockMultipartFile("file", "payload.txt", "text/plain", "hello".getBytes());
        mockMvc.perform(multipart("/api/v1/teachers/me/avatar")
                        .file(badAvatar)
                        .cookie(teacherCookie))
                .andExpect(status().isBadRequest());

        // Upload valid PNG avatar
        byte[] pngBytes = new byte[] {(byte) 137, 80, 78, 71, 13, 10, 26, 10};
        MockMultipartFile avatar = new MockMultipartFile("file", "portrait.png", "image/png", pngBytes);
        mockMvc.perform(multipart("/api/v1/teachers/me/avatar")
                        .file(avatar)
                        .cookie(teacherCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileImageUrl", containsString("/api/v1/teachers/" + approvedTeacher.getId() + "/avatar")));

        // Public avatar endpoint serves the image without auth
        mockMvc.perform(get("/api/v1/teachers/{id}/avatar", approvedTeacher.getId()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(pngBytes));

        // Public profile reflects all updated fields + owned courses and does NOT expose phone/status
        mockMvc.perform(get("/api/v1/teachers/{id}", approvedTeacher.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(approvedTeacher.getId()))
                .andExpect(jsonPath("$.firstName").value("Hossam"))
                .andExpect(jsonPath("$.specialization").value("Pure Mathematics & Calculus"))
                .andExpect(jsonPath("$.bio").value("15 years helping high school students master calculus."))
                .andExpect(jsonPath("$.profileImageUrl", containsString("/api/v1/teachers/" + approvedTeacher.getId() + "/avatar")))
                .andExpect(jsonPath("$.teachingDetails.length()").value(2))
                .andExpect(jsonPath("$.courses.length()").value(1))
                .andExpect(jsonPath("$.courses[0].id").value(ownedCourse.getId()))
                .andExpect(jsonPath("$.phone").doesNotExist())
                .andExpect(jsonPath("$.status").doesNotExist());

        // Pending, deleted, and nonexistent teachers return 404 publicly
        mockMvc.perform(get("/api/v1/teachers/{id}", pendingTeacher.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/teachers/{id}", deletedTeacher.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/teachers/9999999")).andExpect(status().isNotFound());
    }

    private Teacher createTeacher(
            String first, String last, String phone, SubjectEnum subject, TeacherStatus status, boolean deleted) {
        UserAccount user = saveAccount(first, last, phone, Role.TEACHER, deleted);
        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(subject);
        teacher.setStatus(status);
        return teacherRepository.saveAndFlush(teacher);
    }

    private UserAccount saveAccount(String first, String last, String phone, Role role, boolean deleted) {
        UserAccount user = new UserAccount();
        user.setFirstName(first);
        user.setLastName(last);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode("StrongPass123!"));
        user.setRole(role);
        if (deleted) {
            user.setDeletedAt(LocalDateTime.now());
        }
        return userRepository.saveAndFlush(user);
    }

    private Cookie authCookie(UserAccount user) {
        return new Cookie(AuthCookieService.COOKIE_NAME, jwtService.generateToken(user.getId()));
    }
}
