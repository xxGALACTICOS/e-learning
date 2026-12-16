package e_learning.demo.admin;

import e_learning.demo.admin.dto.AdminDashboardStatsResponse;
import e_learning.demo.admin.dto.AdminEnrollmentResponse;
import e_learning.demo.admin.dto.AdminStudentResponse;
import e_learning.demo.admin.dto.CreateEnrollmentRequest;
import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
import e_learning.demo.admin.dto.UpdateStudentRequest;
import e_learning.demo.admin.dto.UpdateTeacherRequest;
import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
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
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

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

    @PersistenceContext
    private EntityManager entityManager;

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
        if (request.getEmail() != null) {
            String email = request.getEmail().isBlank() ? null : request.getEmail().trim().toLowerCase();
            if (email != null && !email.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(email)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered.");
            }
            user.setEmail(email);
        }
        if (request.getSubject() != null) { teacher.setSubject(request.getSubject()); teacher.setSpecialization(request.getSubject().name()); }
        if (request.getBio() != null) teacher.setBio(request.getBio().trim());
        if (request.getPassword() != null && !request.getPassword().isBlank()) user.setPassword(passwordEncoder.encode(request.getPassword()));

        userRepository.save(user);
        Teacher saved = teacherRepository.save(teacher);
        return toPendingTeacherResponse(saved);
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

    @Transactional
    public TeacherReviewResponse reviewTeacher(Long teacherId, boolean approve, Long adminUserId) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can review teachers."));
        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));

        teacher.setStatus(approve ? TeacherStatus.APPROVED : TeacherStatus.REJECTED);
        teacher.setReviewedBy(admin);
        teacher.setReviewedAt(LocalDateTime.now());
        Teacher saved = teacherRepository.save(teacher);

        return new TeacherReviewResponse(
                saved.getId(),
                saved.getStatus(),
                saved.getReviewedAt(),
                approve ? "Teacher approved successfully." : "Teacher registration rejected.");
    }

    @Transactional(readOnly = true)
    public List<AdminStudentResponse> getAllStudents() {
        return studentRepository.findAll().stream().map(this::toStudentResponse).toList();
    }

    @Transactional
    public AdminStudentResponse updateStudent(Long studentId, UpdateStudentRequest request) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        UserAccount user = student.getUserAccount();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student account has no user profile.");
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            String phone = request.getPhone().trim();
            if (!phone.equals(user.getPhone()) && userRepository.existsByPhone(phone)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This phone number is already registered.");
            }
            user.setPhone(phone);
        }
        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null) {
            String email = request.getEmail().isBlank() ? null : request.getEmail().trim().toLowerCase();
            if (email != null && !email.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(email)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered.");
            }
            user.setEmail(email);
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getYear() != null) {
            student.setYear(request.getYear());
        }

        userRepository.save(user);
        Student saved = studentRepository.save(student);
        return toStudentResponse(saved);
    }

    @Transactional
    public void deleteStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        UserAccount user = student.getUserAccount();

        // Remove dependent rows that reference the student before deleting the account.
        entityManager.createNativeQuery("delete from homework_submissions where student_id = :id")
                .setParameter("id", studentId).executeUpdate();
        entityManager.createNativeQuery("delete from quiz_results where student_id = :id")
                .setParameter("id", studentId).executeUpdate();
        entityManager.createNativeQuery("delete from lesson_progress where student_id = :id")
                .setParameter("id", studentId).executeUpdate();
        entityManager.createNativeQuery("delete from enrollments where student_id = :id")
                .setParameter("id", studentId).executeUpdate();

        studentRepository.delete(student);
        if (user != null) {
            userRepository.delete(user);
        }
    }

    @Transactional(readOnly = true)
    public List<AdminEnrollmentResponse> getAllEnrollments() {
        return enrollmentRepository.findAll().stream()
                .filter(enrollment -> enrollment.getCourse() != null && !enrollment.getCourse().isDeleted())
                .map(this::toEnrollmentResponse).toList();
    }

    @Transactional
    public AdminEnrollmentResponse enrollStudent(CreateEnrollmentRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        Course course = courseRepository.findByIdAndDeletedAtIsNull(request.getCourseId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
        if (enrollmentRepository.existsByStudent_IdAndCourse_Id(student.getId(), course.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student is already enrolled in this course.");
        }
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        return toEnrollmentResponse(enrollmentRepository.saveAndFlush(enrollment));
    }

    @Transactional
    public void deleteEnrollment(Long enrollmentId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enrollment not found."));
        enrollmentRepository.delete(enrollment);
    }

    @Transactional(readOnly = true)
    public AdminDashboardStatsResponse getDashboardStats() {
        return new AdminDashboardStatsResponse(
                studentRepository.count(),
                teacherRepository.count(),
                courseRepository.countByDeletedAtIsNull(),
                teacherRepository.findAllByStatus(TeacherStatus.PENDING).size());
    }

    private PendingTeacherResponse toPendingTeacherResponse(Teacher teacher) {
        UserAccount user = teacher.getUserAccount();
        return new PendingTeacherResponse(
                teacher.getId(),
                user != null ? user.getId() : null,
                user != null ? user.getFirstName() : null,
                user != null ? user.getLastName() : null,
                user != null ? user.getPhone() : null,
                user != null ? user.getEmail() : null,
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getStatus(),
                teacher.getReviewedAt());
    }

    private AdminStudentResponse toStudentResponse(Student student) {
        UserAccount user = student.getUserAccount();
        return new AdminStudentResponse(
                student.getId(),
                user != null ? user.getFirstName() : null,
                user != null ? user.getLastName() : null,
                user != null ? user.getPhone() : null,
                user != null ? user.getEmail() : null,
                student.getYear(),
                user != null ? user.getCreatedAt() : null);
    }

    private AdminEnrollmentResponse toEnrollmentResponse(Enrollment enrollment) {
        Student student = enrollment.getStudent();
        UserAccount studentUser = student != null ? student.getUserAccount() : null;
        Course course = enrollment.getCourse();
        return new AdminEnrollmentResponse(
                enrollment.getId(),
                student != null ? student.getId() : null,
                studentUser != null
                        ? ((studentUser.getFirstName() != null ? studentUser.getFirstName() : "") + " "
                                + (studentUser.getLastName() != null ? studentUser.getLastName() : "")).trim()
                        : null,
                studentUser != null ? studentUser.getPhone() : null,
                student != null ? student.getYear() : null,
                course != null ? course.getId() : null,
                course != null ? course.getName() : null,
                course != null ? course.getGrade() : null,
                enrollment.getEnrolledAt());
    }
}
