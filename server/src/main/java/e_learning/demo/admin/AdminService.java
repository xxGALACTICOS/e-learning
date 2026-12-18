package e_learning.demo.admin;

import e_learning.demo.admin.dto.AdminDashboardStatsResponse;
import e_learning.demo.admin.dto.AdminStudentResponse;
import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
import e_learning.demo.admin.dto.UpdateTeacherRequest;
import e_learning.demo.admin.dto.TeacherStudentResponse;
import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.accesscode.AccessCode;
import e_learning.demo.accesscode.AccessCodeRepository;
import e_learning.demo.common.ConflictException;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.homeworksubmission.HomeworkStorageService;
import e_learning.demo.homeworksubmission.HomeworkSubmission;
import e_learning.demo.homeworksubmission.HomeworkSubmissionRepository;
import e_learning.demo.lessonprogress.LessonProgressRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final AdminRepository adminRepository;
    private final TeacherRepository teacherRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final QuizResultRepository quizResultRepository;
    private final HomeworkSubmissionRepository homeworkSubmissionRepository;
    private final HomeworkStorageService homeworkStorageService;
    private final AccessCodeRepository accessCodeRepository;

    @Transactional
    public CreateTeacherResponse createTeacher(CreateTeacherRequest request, Long adminUserId) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Only admins can create teachers."));

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Passwords do not match.");
        }
        if (userRepository.existsByPhone(request.getPhone())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This phone number is already registered.");
        }

        UserAccount user = new UserAccount();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhone(request.getPhone().trim());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.TEACHER);

        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(request.getSubject());
        teacher.setSpecialization(request.getSubject().name());
        teacher.setStatus(TeacherStatus.APPROVED);
        teacher.setReviewedBy(admin);
        teacher.setReviewedAt(LocalDateTime.now());

        Teacher saved = teacherRepository.save(teacher);
        return new CreateTeacherResponse(
                saved.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                request.getSubject(),
                saved.getStatus(),
                "Teacher account created successfully.");
    }

    @Transactional(readOnly = true)
    public List<PendingTeacherResponse> getPendingTeachers() {
        return teacherRepository.findAllByStatus(TeacherStatus.PENDING)
                .stream()
                .map(this::toPendingTeacherResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PendingTeacherResponse> getAllTeachers() {
        return teacherRepository.findAll().stream().map(this::toPendingTeacherResponse).toList();
    }

    @Transactional
    public PendingTeacherResponse updateTeacher(Long teacherId, UpdateTeacherRequest request) {
        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));
        UserAccount user = teacher.getUserAccount();

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            String phone = request.getPhone().trim();
            if (!phone.equals(user.getPhone()) && userRepository.existsByPhone(phone)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This phone number is already registered.");
            }
            user.setPhone(phone);
        }
        if (request.getFirstName() != null && !request.getFirstName().isBlank()) user.setFirstName(request.getFirstName().trim());
        if (request.getLastName() != null && !request.getLastName().isBlank()) user.setLastName(request.getLastName().trim());
        if (request.getSubject() != null) { teacher.setSubject(request.getSubject()); teacher.setSpecialization(request.getSubject().name()); }
        if (request.getBio() != null) teacher.setBio(request.getBio().trim());
        if (request.getPassword() != null && !request.getPassword().isBlank()) user.setPassword(passwordEncoder.encode(request.getPassword()));

        userRepository.save(user);
        Teacher saved = teacherRepository.save(teacher);
        return toPendingTeacherResponse(saved);
    }

    @Transactional
    public TeacherReviewResponse reviewTeacher(Long teacherId, TeacherStatus targetStatus, Long adminUserId) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Only admins can review teacher accounts."));
        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));

        teacher.setStatus(targetStatus);
        teacher.setReviewedBy(admin);
        teacher.setReviewedAt(LocalDateTime.now());
        Teacher saved = teacherRepository.saveAndFlush(teacher);

        String message = targetStatus == TeacherStatus.APPROVED
                ? "Teacher account approved."
                : "Teacher account rejected.";
        return new TeacherReviewResponse(saved.getId(), saved.getStatus(), saved.getReviewedAt(), message);
    }

    @Transactional
    public void deleteTeacher(Long teacherId) {
        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));
        UserAccount user = teacher.getUserAccount();
        teacherRepository.delete(teacher);
        if (user != null) {
            userRepository.delete(user);
        }
    }

    @Transactional(readOnly = true)
    public List<AdminStudentResponse> getAllStudents() {
        Map<Long, List<AdminStudentResponse.StudentEnrollmentSummary>> enrollmentsByStudent =
                enrollmentRepository.findAllDetailed().stream()
                        .collect(Collectors.groupingBy(
                                e -> e.getStudent().getId(),
                                Collectors.mapping(
                                        e -> new AdminStudentResponse.StudentEnrollmentSummary(
                                                e.getCourse().getId(),
                                                e.getCourse().getName(),
                                                e.getEnrolledAt()),
                                        Collectors.toList())));
        return studentRepository.findAll().stream()
                .map(student -> toStudentResponse(
                        student, enrollmentsByStudent.getOrDefault(student.getId(), List.of())))
                .toList();
    }

    @Transactional
    public void deleteStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));

        List<String> storageKeys = homeworkSubmissionRepository.findAllByStudent_Id(studentId).stream()
                .map(HomeworkSubmission::getStorageKey)
                .filter(key -> key != null && !key.isBlank())
                .toList();

        homeworkSubmissionRepository.deleteAllByStudent_Id(studentId);
        lessonProgressRepository.deleteAllByStudent_Id(studentId);
        quizResultRepository.deleteAllByStudent_Id(studentId);
        enrollmentRepository.deleteAllByStudent_Id(studentId);

        List<AccessCode> redeemedCodes = accessCodeRepository.findAllByUsedBy_Id(studentId);
        if (!redeemedCodes.isEmpty()) {
            LocalDateTime fallbackUsedAt = LocalDateTime.now();
            for (AccessCode code : redeemedCodes) {
                if (code.getUsedAt() == null) {
                    code.setUsedAt(fallbackUsedAt);
                }
                code.setUsedBy(null);
            }
            accessCodeRepository.saveAllAndFlush(redeemedCodes);
        }

        homeworkSubmissionRepository.flush();
        lessonProgressRepository.flush();
        quizResultRepository.flush();
        enrollmentRepository.flush();

        UserAccount user = student.getUserAccount();
        studentRepository.delete(student);
        studentRepository.flush();
        if (user != null) {
            userRepository.delete(user);
            userRepository.flush();
        }

        storageKeys.forEach(homeworkStorageService::deleteQuietly);
    }

    @Transactional
    public EnrollmentResponse enrollStudentInCourse(Long studentId, String courseId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        String normalizedCourseId = courseId == null ? "" : courseId.trim();
        Course course = courseRepository.findById(normalizedCourseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
        if (enrollmentRepository.existsByStudent_IdAndCourse_Id(student.getId(), normalizedCourseId)) {
            throw new ConflictException("Student is already enrolled in this course.");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
        return new EnrollmentResponse(
                saved.getId(),
                course.getId(),
                course.getName(),
                course.getCoverImage(),
                course.getGrade(),
                saved.getEnrolledAt());
    }

    @Transactional
    public void unenrollStudentFromCourse(Long studentId, String courseId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found.");
        }
        String normalizedCourseId = courseId == null ? "" : courseId.trim();
        Enrollment enrollment = enrollmentRepository.findByStudent_IdAndCourse_Id(studentId, normalizedCourseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student is not enrolled in this course."));
        enrollmentRepository.delete(enrollment);
        enrollmentRepository.flush();
    }

    @Transactional(readOnly = true)
    public AdminDashboardStatsResponse getDashboardStats() {
        return new AdminDashboardStatsResponse(
                studentRepository.count(),
                teacherRepository.count(),
                courseRepository.count(),
                teacherRepository.findAllByStatus(TeacherStatus.PENDING).size());
    }

    @Transactional(readOnly = true)
    public List<TeacherStudentResponse> getStudentsForTeacher(Long teacherId) {
        teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));
        return enrollmentRepository.findAllDetailedByTeacherId(teacherId).stream()
                .map(this::toTeacherStudentResponse)
                .toList();
    }

    private TeacherStudentResponse toTeacherStudentResponse(Enrollment enrollment) {
        Student student = enrollment.getStudent();
        UserAccount user = student.getUserAccount();
        return new TeacherStudentResponse(
                student.getId(),
                user != null ? user.getFirstName() : null,
                user != null ? user.getLastName() : null,
                user != null ? user.getPhone() : null,
                student.getYear(),
                enrollment.getCourse().getId(),
                enrollment.getCourse().getName(),
                enrollment.getEnrolledAt());
    }

    private PendingTeacherResponse toPendingTeacherResponse(Teacher teacher) {
        UserAccount user = teacher.getUserAccount();
        return new PendingTeacherResponse(
                teacher.getId(),
                user != null ? user.getId() : null,
                user != null ? user.getFirstName() : null,
                user != null ? user.getLastName() : null,
                user != null ? user.getPhone() : null,
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getStatus(),
                teacher.getReviewedAt());
    }

    private AdminStudentResponse toStudentResponse(
            Student student,
            List<AdminStudentResponse.StudentEnrollmentSummary> enrollments) {
        UserAccount user = student.getUserAccount();
        return new AdminStudentResponse(
                student.getId(),
                user != null ? user.getFirstName() : null,
                user != null ? user.getLastName() : null,
                user != null ? user.getPhone() : null,
                student.getYear(),
                enrollments.size(),
                enrollments);
    }
}
