package e_learning.demo.admin;

import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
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

@Service
@RequiredArgsConstructor
public class AdminService {

    private final AdminRepository adminRepository;
    private final TeacherRepository teacherRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public CreateTeacherResponse createTeacher(CreateTeacherRequest request, Long adminUserId) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Admin profile not found."));

        String phone = request.getPhone().trim();
        if (userRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This phone number is already registered.");
        }

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password and confirm password do not match.");
        }

        UserAccount user = new UserAccount();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.TEACHER);

        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(request.getSubject());
        teacher.setStatus(TeacherStatus.APPROVED);
        teacher.setReviewedAt(LocalDateTime.now());
        teacher.setReviewedBy(admin);

        Teacher saved = teacherRepository.save(teacher);
        return new CreateTeacherResponse(
                saved.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                saved.getSubject(),
                saved.getStatus(),
                "Teacher account created and approved successfully."
        );
    }

    @Transactional(readOnly = true)
    public List<PendingTeacherResponse> getPendingTeachers() {
        return teacherRepository.findAllByStatus(TeacherStatus.PENDING)
                .stream()
                .map(this::toPendingTeacherResponse)
                .toList();
    }
    private TeacherReviewResponse reviewTeacher(Long teacherId, Long adminUserId,
                                                TeacherStatus newStatus, String message) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Admin profile not found."));

        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Teacher not found."));

        if (teacher.getStatus() != TeacherStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only pending teacher applications can be reviewed.");
        }

        teacher.setStatus(newStatus);
        teacher.setReviewedAt(LocalDateTime.now());
        teacher.setReviewedBy(admin);

        UserAccount teacherUser = teacher.getUserAccount();
        if (newStatus == TeacherStatus.REJECTED) {
            // Rejected teachers remain registered, but cannot authenticate as teachers.
            teacherUser.setDeletedAt(null);
        }

        Teacher saved = teacherRepository.save(teacher);
        return new TeacherReviewResponse(
                saved.getId(), saved.getStatus(), saved.getReviewedAt(), message);
    }

    private PendingTeacherResponse toPendingTeacherResponse(Teacher teacher) {
        UserAccount user = teacher.getUserAccount();
        return new PendingTeacherResponse(
                teacher.getId(),
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getEmail(),
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getStatus(),
                user.getCreatedAt()
        );
    }
}
