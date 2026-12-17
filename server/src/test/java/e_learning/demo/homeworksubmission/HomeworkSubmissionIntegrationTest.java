package e_learning.demo.homeworksubmission;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import java.nio.charset.StandardCharsets;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "app.homework.storage-dir=${java.io.tmpdir}/elearning-hw-test")
class HomeworkSubmissionIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private TeacherRepository teacherRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private HomeworkRepository homeworkRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private HomeworkSubmissionRepository submissionRepository;

    private Cookie teacherACookie;
    private Cookie teacherBCookie;
    private Cookie adminCookie;
    private Cookie studentEnrolledCookie;
    private Cookie studentUnenrolledCookie;
    private Course courseA;
    private Lesson homeworkLesson;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).replaceAll("[^0-9]", "7");
        while (suffix.length() < 6) {
            suffix = suffix + "3";
        }

        UserAccount adminUser = saveAccount("Admin", "HW", "0161" + suffix + "1", Role.ADMIN);
        Admin admin = new Admin();
        admin.setUserAccount(adminUser);
        adminRepository.saveAndFlush(admin);
        adminCookie = authCookie(adminUser);

        Teacher teacherA = createApprovedTeacher("Nadia", "Owner", "0162" + suffix + "2", SubjectEnum.MATHEMATICS);
        teacherACookie = authCookie(teacherA.getUserAccount());

        Teacher teacherB = createApprovedTeacher("Samir", "Other", "0163" + suffix + "3", SubjectEnum.SCIENCE);
        teacherBCookie = authCookie(teacherB.getUserAccount());

        Student enrolled = createStudent("Youssef", "Enrolled", "0164" + suffix + "4");
        studentEnrolledCookie = authCookie(enrolled.getUserAccount());

        Student unenrolled = createStudent("Hana", "Unenrolled", "0165" + suffix + "5");
        studentUnenrolledCookie = authCookie(unenrolled.getUserAccount());

        courseA = new Course("HW Course " + suffix, "Homework course", GradeEnum.SEC_3, 200, null);
        courseA.setTeacher(teacherA);
        courseA = courseRepository.saveAndFlush(courseA);

        Section section = sectionRepository.saveAndFlush(new Section("Unit 1", 1, courseA));
        Homework hw = homeworkRepository.saveAndFlush(
                new Homework("courses/" + courseA.getId() + "/hw1.pdf", "https://example.com/hw1.pdf", 1024L, "application/pdf"));
        homeworkLesson = lessonRepository.saveAndFlush(
                new Lesson("Sheet 1", "Solve exercises 1-5", LessonType.HOMEWORK, section, 1, hw.getId(), courseA));

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(enrolled);
        enrollment.setCourse(courseA);
        enrollmentRepository.saveAndFlush(enrollment);
    }

    @Test
    void fullStudentSubmitReplaceTeacherGradeAndAuthorizedDownloadWorkflow() throws Exception {
        byte[] pdfV1 = "%PDF-1.4 version 1".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile fileV1 = new MockMultipartFile("file", "sheet1-v1.pdf", "application/pdf", pdfV1);

        // Unenrolled student is rejected
        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(fileV1)
                        .cookie(studentUnenrolledCookie))
                .andExpect(status().isForbidden());

        // Unsupported file type is rejected with 400
        MockMultipartFile badFile = new MockMultipartFile("file", "script.exe", "application/octet-stream", "MZ".getBytes());
        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(badFile)
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isBadRequest());

        // Enrolled student uploads v1
        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(fileV1)
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.fileName").value("sheet1-v1.pdf"))
                .andExpect(jsonPath("$.courseId").value(courseA.getId()));

        // Lesson is automatically marked completed in student progress
        mockMvc.perform(get("/api/v1/courses/{id}/progress", courseA.getId())
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedLessons").value(1));

        // Replacing before grading updates the same submission (no duplicate rows)
        byte[] pdfV2 = "%PDF-1.4 version 2".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile fileV2 = new MockMultipartFile("file", "sheet1-v2.pdf", "application/pdf", pdfV2);
        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(fileV2)
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileName").value("sheet1-v2.pdf"));

        String submissionId = String.valueOf(
                submissionRepository.findAllByCourseIdIn(java.util.List.of(courseA.getId()))
                        .stream()
                        .findFirst()
                        .orElseThrow()
                        .getId());

        // Cross-teacher cannot list this course's submissions, cannot grade, cannot download
        mockMvc.perform(get("/api/v1/homework-submissions")
                        .param("courseId", courseA.getId())
                        .cookie(teacherBCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/homework-submissions")
                        .cookie(teacherBCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(patch("/api/v1/homework-submissions/{id}/grade", submissionId)
                        .cookie(teacherBCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"score": 18, "maxScore": 20, "feedback": "Unauthorized"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/homework-submissions/{id}/file", submissionId)
                        .cookie(teacherBCookie))
                .andExpect(status().isForbidden());

        // Another student cannot download this student's file
        mockMvc.perform(get("/api/v1/homework-submissions/{id}/file", submissionId)
                        .cookie(studentUnenrolledCookie))
                .andExpect(status().isForbidden());

        // Owning teacher lists submissions, downloads file, and grades it
        mockMvc.perform(get("/api/v1/homework-submissions")
                        .cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(submissionId))
                .andExpect(jsonPath("$[0].studentName").value("Youssef Enrolled"));

        mockMvc.perform(get("/api/v1/homework-submissions/{id}/file", submissionId)
                        .cookie(teacherACookie))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("sheet1-v2.pdf")))
                .andExpect(content().bytes(pdfV2));

        mockMvc.perform(patch("/api/v1/homework-submissions/{id}/grade", submissionId)
                        .cookie(teacherACookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"score": 19, "maxScore": 20, "feedback": "Well structured steps."}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("GRADED"))
                .andExpect(jsonPath("$.score").value(19))
                .andExpect(jsonPath("$.feedback").value("Well structured steps."));

        // Student sees grade/feedback (single + full list) and cannot replace or delete after grading (409 Conflict)
        mockMvc.perform(get("/api/v1/lessons/{id}/homework/submission/me", homeworkLesson.getId())
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("GRADED"))
                .andExpect(jsonPath("$.score").value(19));

        mockMvc.perform(get("/api/v1/students/me/homework-submissions")
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(submissionId))
                .andExpect(jsonPath("$[0].score").value(19))
                .andExpect(jsonPath("$[0].feedback").value("Well structured steps."));

        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(fileV1)
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isConflict());

        mockMvc.perform(delete("/api/v1/lessons/{id}/homework/submission/me", homeworkLesson.getId())
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isConflict());

        // Admin can also download and re-grade
        mockMvc.perform(get("/api/v1/homework-submissions/{id}/file", submissionId)
                        .cookie(adminCookie))
                .andExpect(status().isOk());
    }

    @Test
    void studentCanWithdrawUngradedSubmission() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "draft.png", "image/png", new byte[] {(byte) 137, 80, 78, 71});

        mockMvc.perform(multipart("/api/v1/lessons/{id}/homework/submission", homeworkLesson.getId())
                        .file(file)
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/v1/lessons/{id}/homework/submission/me", homeworkLesson.getId())
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/lessons/{id}/homework/submission/me", homeworkLesson.getId())
                        .cookie(studentEnrolledCookie))
                .andExpect(status().isNotFound());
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
