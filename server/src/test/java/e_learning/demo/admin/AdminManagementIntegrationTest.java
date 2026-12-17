package e_learning.demo.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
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
class AdminManagementIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    private Cookie adminCookie;
    private Cookie teacherCookie;
    private Cookie studentCookie;
    private Teacher pendingTeacher;
    private Teacher approvedTeacher;
    private Student enrolledStudent;
    private Course teacherCourse;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "4");
        while (suffix.length() < 6) {
            suffix = suffix + "9";
        }

        UserAccount adminUser = saveAccount("Root", "Admin", "0141" + suffix + "1", Role.ADMIN);
        Admin admin = new Admin();
        admin.setUserAccount(adminUser);
        adminRepository.saveAndFlush(admin);
        adminCookie = authCookie(adminUser);

        pendingTeacher = createTeacher("Pending", "Applicant", "0142" + suffix + "2", SubjectEnum.ENGLISH, TeacherStatus.PENDING);
        approvedTeacher = createTeacher("Active", "Teacher", "0143" + suffix + "3", SubjectEnum.MATHEMATICS, TeacherStatus.APPROVED);
        teacherCookie = authCookie(approvedTeacher.getUserAccount());

        enrolledStudent = createStudent("Mazen", "Learner", "0144" + suffix + "4");
        studentCookie = authCookie(enrolledStudent.getUserAccount());

        teacherCourse = new Course("Admin Inspect Course " + suffix, "Desc", GradeEnum.SEC_3, 250, null);
        teacherCourse.setTeacher(approvedTeacher);
        teacherCourse.setStatus(CourseStatus.PUBLISHED);
        teacherCourse = courseRepository.saveAndFlush(teacherCourse);

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(enrolledStudent);
        enrollment.setCourse(teacherCourse);
        enrollmentRepository.saveAndFlush(enrollment);
    }

    @Test
    void adminApprovesRejectsTeachersAndInspectsRealEnrollmentsWhileNonAdminsAreBlocked() throws Exception {
        // Non-admin attempts are rejected with 403
        mockMvc.perform(post("/api/v1/admin/teachers/{id}/approve", pendingTeacher.getId())
                        .cookie(teacherCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/students").cookie(studentCookie))
                .andExpect(status().isForbidden());

        // Approve pending teacher
        mockMvc.perform(post("/api/v1/admin/teachers/{id}/approve", pendingTeacher.getId())
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teacherId").value(pendingTeacher.getId()))
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // Reject teacher
        mockMvc.perform(post("/api/v1/admin/teachers/{id}/reject", pendingTeacher.getId())
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        // Admin inspects students with real enrollment summaries
        mockMvc.perform(get("/api/v1/admin/students").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)].enrolledCoursesCount", enrolledStudent.getId()).value(1))
                .andExpect(jsonPath("$[?(@.id == %d)].enrollments[0].courseId", enrolledStudent.getId()).value(teacherCourse.getId()));

        // Admin inspects a teacher's real enrolled students (no longer an empty stub)
        mockMvc.perform(get("/api/v1/admin/teachers/{id}/students", approvedTeacher.getId())
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].studentId").value(enrolledStudent.getId()))
                .andExpect(jsonPath("$[0].courseId").value(teacherCourse.getId()));
    }

    private Teacher createTeacher(String first, String last, String phone, SubjectEnum subject, TeacherStatus status) {
        UserAccount user = saveAccount(first, last, phone, Role.TEACHER);
        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(subject);
        teacher.setStatus(status);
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
