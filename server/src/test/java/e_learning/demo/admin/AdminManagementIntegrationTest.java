package e_learning.demo.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import e_learning.demo.Lesson.Types.Quiz.QuizResult;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.accesscode.AccessCode;
import e_learning.demo.accesscode.AccessCodeRepository;
import e_learning.demo.auth.AuthCookieService;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.homeworksubmission.HomeworkStorageService;
import e_learning.demo.homeworksubmission.HomeworkSubmission;
import e_learning.demo.homeworksubmission.HomeworkSubmissionRepository;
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
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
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
    @Autowired private SectionRepository sectionRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private LessonProgressRepository lessonProgressRepository;
    @Autowired private QuizResultRepository quizResultRepository;
    @Autowired private HomeworkSubmissionRepository homeworkSubmissionRepository;
    @Autowired private HomeworkStorageService homeworkStorageService;
    @Autowired private AccessCodeRepository accessCodeRepository;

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

    @Test
    void adminCanEnrollAndRemoveStudentFromAnyCourseWhileNonAdminsAreBlocked() throws Exception {
        Course draftCourse = new Course("Draft Physics Course", "Draft desc", GradeEnum.SEC_2, 180, null);
        draftCourse.setTeacher(approvedTeacher);
        draftCourse.setStatus(CourseStatus.DRAFT);
        draftCourse = courseRepository.saveAndFlush(draftCourse);

        String enrollBody = "{\"courseId\":\"" + draftCourse.getId() + "\"}";

        // Non-admins and anonymous users are blocked from all student management actions
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .cookie(teacherCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .cookie(studentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/admin/students/{id}/enrollments/{courseId}", enrolledStudent.getId(), teacherCourse.getId())
                        .cookie(teacherCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/admin/students/{id}", enrolledStudent.getId())
                        .cookie(studentCookie))
                .andExpect(status().isForbidden());

        // Admin can enroll a student into ANY course (even DRAFT and different grade)
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.courseId").value(draftCourse.getId()))
                .andExpect(jsonPath("$.courseName").value("Draft Physics Course"));

        assertThat(enrollmentRepository.existsByStudent_IdAndCourse_Id(enrolledStudent.getId(), draftCourse.getId())).isTrue();

        // Duplicate enrollment returns 409 Conflict
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isConflict());

        // Missing student or missing course returns 404 Not Found
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", 999999L)
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollBody))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/admin/students/{id}/enrollments", enrolledStudent.getId())
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":\"missing-course-id\"}"))
                .andExpect(status().isNotFound());

        // Admin can remove a student from any enrolled course
        mockMvc.perform(delete("/api/v1/admin/students/{id}/enrollments/{courseId}", enrolledStudent.getId(), teacherCourse.getId())
                        .cookie(adminCookie))
                .andExpect(status().isNoContent());

        assertThat(enrollmentRepository.existsByStudent_IdAndCourse_Id(enrolledStudent.getId(), teacherCourse.getId())).isFalse();
        assertThat(enrollmentRepository.existsByStudent_IdAndCourse_Id(enrolledStudent.getId(), draftCourse.getId())).isTrue();

        // Removing again returns 404 Not Found
        mockMvc.perform(delete("/api/v1/admin/students/{id}/enrollments/{courseId}", enrolledStudent.getId(), teacherCourse.getId())
                        .cookie(adminCookie))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminCanDeleteStudentEntirelyIncludingRelatedRecordsAndFiles() throws Exception {
        Long studentId = enrolledStudent.getId();
        Long userId = enrolledStudent.getUserAccount().getId();

        Section section = sectionRepository.saveAndFlush(new Section("Unit 1", 1, teacherCourse));
        Lesson quizLesson = lessonRepository.saveAndFlush(
                new Lesson("Quiz 1", "Desc", LessonType.QUIZ, section, 1, "quiz-mat-1", teacherCourse));
        Lesson hwLesson = lessonRepository.saveAndFlush(
                new Lesson("Homework 1", "Desc", LessonType.HOMEWORK, section, 2, "hw-mat-1", teacherCourse));

        LessonProgress progress = new LessonProgress();
        progress.setStudent(enrolledStudent);
        progress.setLesson(quizLesson);
        lessonProgressRepository.saveAndFlush(progress);

        QuizResult quizResult = new QuizResult();
        quizResult.setStudent(enrolledStudent);
        quizResult.setLesson(quizLesson);
        quizResult.setScore(4);
        quizResult.setTotalQuestions(5);
        quizResultRepository.saveAndFlush(quizResult);

        MockMultipartFile file = new MockMultipartFile(
                "file", "solution.pdf", "application/pdf", "%PDF-1.4 test".getBytes(StandardCharsets.UTF_8));
        HomeworkStorageService.StoredHomeworkFile storedFile = homeworkStorageService.store(
                teacherCourse.getId(), hwLesson.getId(), studentId, file);

        HomeworkSubmission submission = new HomeworkSubmission();
        submission.setStudent(enrolledStudent);
        submission.setLesson(hwLesson);
        submission.setCourse(teacherCourse);
        submission.setFileName(storedFile.fileName());
        submission.setContentType(storedFile.contentType());
        submission.setSizeBytes(storedFile.sizeBytes());
        submission.setStorageKey(storedFile.storageKey());
        homeworkSubmissionRepository.saveAndFlush(submission);

        String uniqueCode = "DEL" + UUID.randomUUID().toString().replaceAll("[^A-Z0-9]", "").substring(0, 9).toUpperCase();
        AccessCode redeemedCode = new AccessCode();
        redeemedCode.setCode(uniqueCode);
        redeemedCode.setCourse(teacherCourse);
        redeemedCode.setBatchId("batch-del-test");
        redeemedCode.setUsedBy(enrolledStudent);
        redeemedCode.setUsedAt(LocalDateTime.now());
        redeemedCode = accessCodeRepository.saveAndFlush(redeemedCode);

        // Delete the student completely
        mockMvc.perform(delete("/api/v1/admin/students/{id}", studentId)
                        .cookie(adminCookie))
                .andExpect(status().isNoContent());

        assertThat(studentRepository.existsById(studentId)).isFalse();
        assertThat(userRepository.existsById(userId)).isFalse();
        assertThat(enrollmentRepository.findAllByStudent_Id(studentId)).isEmpty();
        assertThat(lessonProgressRepository.findAllByStudent_IdAndLesson_Course_Id(studentId, teacherCourse.getId())).isEmpty();
        assertThat(quizResultRepository.findAllByStudent_Id(studentId)).isEmpty();
        assertThat(homeworkSubmissionRepository.findAllByStudent_Id(studentId)).isEmpty();

        // Homework file is removed from storage
        assertThatThrownBy(() -> homeworkStorageService.loadAsResource(storedFile.storageKey()))
                .isInstanceOf(EntityNotFoundException.class);

        // Redeemed access code remains marked as used and cannot be redeemed by another student
        AccessCode reloadedCode = accessCodeRepository.findById(redeemedCode.getId()).orElseThrow();
        assertThat(reloadedCode.getUsedBy()).isNull();
        assertThat(reloadedCode.getUsedAt()).isNotNull();

        Student anotherStudent = createStudent("Other", "Student", "0149" + uniqueCode.replaceAll("[^0-9]", "1") + "9999999".substring(0, Math.max(0, 7 - uniqueCode.replaceAll("[^0-9]", "1").length())));
        Cookie anotherStudentCookie = authCookie(anotherStudent.getUserAccount());
        mockMvc.perform(post("/api/v1/access-codes/redeem")
                        .cookie(anotherStudentCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":\"" + teacherCourse.getId() + "\",\"code\":\"" + uniqueCode + "\"}"))
                .andExpect(status().isConflict());

        // Deleted student's old cookie is immediately rejected
        mockMvc.perform(get("/api/auth/me").cookie(studentCookie))
                .andExpect(status().isUnauthorized());

        // Deleting a missing student returns 404
        mockMvc.perform(delete("/api/v1/admin/students/{id}", studentId)
                        .cookie(adminCookie))
                .andExpect(status().isNotFound());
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
