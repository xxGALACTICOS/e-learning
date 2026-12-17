package e_learning.demo.auth;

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
import e_learning.demo.admin.Admin;
import e_learning.demo.admin.AdminRepository;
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
class SecurityRoleMatrixTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    private Cookie adminCookie;
    private Cookie teacherCookie;
    private Cookie pendingTeacherCookie;
    private Cookie enrolledStudentCookie;
    private Cookie unenrolledStudentCookie;
    private Course course;
    private Lesson tutorialLesson;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "7");
        while (suffix.length() < 6) {
            suffix = suffix + "3";
        }

        // Create Admin & Teacher accounts first so Student.id != UserAccount.id.
        UserAccount adminUser = saveAccount("Admin", "One", "0101" + suffix + "1", Role.ADMIN);
        Admin admin = new Admin();
        admin.setUserAccount(adminUser);
        adminRepository.saveAndFlush(admin);
        adminCookie = authCookie(adminUser);

        UserAccount teacherUser = saveAccount("Teacher", "One", "0102" + suffix + "2", Role.TEACHER);
        Teacher teacher = new Teacher();
        teacher.setUserAccount(teacherUser);
        teacher.setSubject(SubjectEnum.MATHEMATICS);
        teacher.setStatus(TeacherStatus.APPROVED);
        teacherRepository.saveAndFlush(teacher);
        teacherCookie = authCookie(teacherUser);

        UserAccount pendingTeacherUser = saveAccount("Pending", "Teacher", "0105" + suffix + "5", Role.TEACHER);
        Teacher pendingTeacher = new Teacher();
        pendingTeacher.setUserAccount(pendingTeacherUser);
        pendingTeacher.setSubject(SubjectEnum.SCIENCE);
        pendingTeacher.setStatus(TeacherStatus.PENDING);
        teacherRepository.saveAndFlush(pendingTeacher);
        pendingTeacherCookie = authCookie(pendingTeacherUser);

        UserAccount enrolledUser = saveAccount("Sara", "Enrolled", "0103" + suffix + "3", Role.STUDENT);
        Student enrolledStudent = new Student();
        enrolledStudent.setUserAccount(enrolledUser);
        enrolledStudent.setYear(GradeEnum.SEC_3);
        enrolledStudent = studentRepository.saveAndFlush(enrolledStudent);
        enrolledStudentCookie = authCookie(enrolledUser);

        UserAccount unenrolledUser = saveAccount("Omar", "Other", "0104" + suffix + "4", Role.STUDENT);
        Student unenrolledStudent = new Student();
        unenrolledStudent.setUserAccount(unenrolledUser);
        unenrolledStudent.setYear(GradeEnum.SEC_3);
        studentRepository.saveAndFlush(unenrolledStudent);
        unenrolledStudentCookie = authCookie(unenrolledUser);

        Course ownedCourse = new Course("Matrix Test Course " + suffix, "Description", GradeEnum.SEC_3, 300, null);
        ownedCourse.setTeacher(teacher);
        ownedCourse.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.saveAndFlush(ownedCourse);
        Section section = sectionRepository.saveAndFlush(new Section("Week 1", 1, course));
        Tutorial tutorial = tutorialRepository.saveAndFlush(
                new Tutorial(null, "https://www.youtube.com/watch?v=dQw4w9WgXcQ", null, "video/youtube"));
        tutorialLesson = lessonRepository.saveAndFlush(
                new Lesson("Intro Video", "Intro desc", LessonType.TUTORIAL, section, 1, tutorial.getId(), course));

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(enrolledStudent);
        enrollment.setCourse(course);
        enrollmentRepository.saveAndFlush(enrollment);
    }

    @Test
    void authMeRestoresValidCookieAndRejectsAnonymousInvalidAndPendingTeacher() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.COOKIE_NAME, "not-a-jwt")))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").cookie(enrolledStudentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STUDENT"));

        mockMvc.perform(get("/api/auth/me").cookie(teacherCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("TEACHER"));

        mockMvc.perform(get("/api/auth/me").cookie(pendingTeacherCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isNoContent());
    }

    @Test
    void adminEndpointsRequireAdminRole() throws Exception {
        mockMvc.perform(get("/api/v1/admin/stats"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/stats").cookie(enrolledStudentCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/stats").cookie(teacherCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/stats").cookie(adminCookie))
                .andExpect(status().isOk());
    }

    @Test
    void studentEndpointsRejectNonStudentsAndAllowStudents() throws Exception {
        mockMvc.perform(get("/api/v1/students/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/students/me").cookie(teacherCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/students/me").cookie(adminCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/students/me").cookie(enrolledStudentCookie))
                .andExpect(status().isOk());
    }

    @Test
    void watchEndpointEnforcesStudentRoleAndEnrollmentUsingStudentIdentity() throws Exception {
        String watchPath = "/api/v1/courses/" + course.getId() + "/lessons/" + tutorialLesson.getId() + "/watch";
        String previewPath = "/api/v1/courses/" + course.getId() + "/lessons/" + tutorialLesson.getId() + "/preview";

        // Anonymous rejected on both
        mockMvc.perform(get(watchPath)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(previewPath)).andExpect(status().isUnauthorized());

        // Enrolled student can watch (even when UserAccount.id != Student.id), cannot preview
        mockMvc.perform(get(watchPath).cookie(enrolledStudentCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
        mockMvc.perform(get(previewPath).cookie(enrolledStudentCookie))
                .andExpect(status().isForbidden());

        // Non-enrolled student is forbidden from watching
        mockMvc.perform(get(watchPath).cookie(unenrolledStudentCookie))
                .andExpect(status().isForbidden());

        // Teacher and Admin are forbidden from student watch, but allowed on preview
        mockMvc.perform(get(watchPath).cookie(teacherCookie)).andExpect(status().isForbidden());
        mockMvc.perform(get(watchPath).cookie(adminCookie)).andExpect(status().isForbidden());
        mockMvc.perform(get(previewPath).cookie(teacherCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
        mockMvc.perform(get(previewPath).cookie(adminCookie))
                .andExpect(status().isOk());
    }

    @Test
    void e2eEndpointsAreDeniedByDefault() throws Exception {
        mockMvc.perform(post("/api/v1/e2e/courses/mock"))
                .andExpect(status().isUnauthorized());
    }

    private UserAccount saveAccount(String firstName, String lastName, String phone, Role role) {
        UserAccount user = new UserAccount();
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode("StrongPass123!"));
        user.setRole(role);
        return userRepository.saveAndFlush(user);
    }

    private Cookie authCookie(UserAccount user) {
        return new Cookie(AuthCookieService.COOKIE_NAME, jwtService.generateToken(user.getId()));
    }
}
