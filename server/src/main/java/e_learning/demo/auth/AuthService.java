package e_learning.demo.auth;

import e_learning.demo.auth.dto.AuthResponse;
import e_learning.demo.auth.dto.LoginRequest;
import e_learning.demo.auth.dto.RegisterRequest;
import e_learning.demo.auth.dto.ResetPasswordRequest;
import e_learning.demo.auth.otp.OtpService;
import e_learning.demo.auth.otp.dto.OtpPurpose;
import e_learning.demo.admin.AdminRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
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

@Service
@RequiredArgsConstructor
public class AuthService {

    private final StudentService studentService;
    private final TeacherRepository teacherRepository;
    private final AdminRepository adminRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;

    public record AuthResult(String token, AuthResponse response) {
    }

    @Transactional
    public AuthResult register(RegisterRequest request) {
        otpService.consumeSignupVerificationTicket(
            request.getVerificationToken(),
            request.getPhone(),
            null
        );

        if (userRepository.existsByPhone(request.getPhone())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This phone number is already registered."
            );
        }

        UserAccount user = new UserAccount();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhone(request.getPhone());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.STUDENT);

        Student student = new Student();
        student.setUserAccount(user);
        student.setYear(request.getYear());

        Student savedStudent = studentService.createStudent(student);
        return result(user, savedStudent.getId(), savedStudent);
    }

    @Transactional(readOnly = true)
    public AuthResult login(LoginRequest request) {
        String phone = request.getPhone().trim();
        UserAccount user = userRepository.findByPhoneAndDeletedAtIsNull(phone)
            .orElseThrow(this::invalidCredentials);

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw invalidCredentials();
        }

        if (user.getRole() == Role.STUDENT) {
            Student student = studentService.findByPhone(user.getPhone())
                .orElseThrow(this::invalidCredentials);
            return result(user, student.getId(), student);
        }

        if (user.getRole() == Role.TEACHER) {
            var teacher = teacherRepository
                .findByUserAccount_IdAndStatus(user.getId(), TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your teacher account is pending admin approval or has been rejected."
                ));
            return result(user, teacher.getId(), null);
        }

        if (user.getRole() == Role.ADMIN) {
            var admin = adminRepository.findByUserAccount_Id(user.getId())
                .orElseThrow(this::invalidCredentials);
            return result(user, admin.getId(), null);
        }

        throw invalidCredentials();
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        otpService.consumeVerificationTicket(
            request.verificationToken(),
            request.phone(),
            OtpPurpose.PASSWORD_RESET
        );

        UserAccount user = userRepository.findByPhoneAndDeletedAtIsNull(request.phone())
            .orElseThrow(this::invalidCredentials);

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse me(Long userId) {
        UserAccount user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(this::invalidCredentials);

        if (user.getRole() == Role.STUDENT) {
            Student student = studentService.findByPhone(user.getPhone())
                    .orElseThrow(this::invalidCredentials);
            return new AuthResponse(student.getId(), user.getFirstName(), user.getLastName(), user.getPhone(), student.getYear(), user.getRole());
        }

        if (user.getRole() == Role.TEACHER) {
            var teacher = teacherRepository
                    .findByUserAccount_IdAndStatus(user.getId(), TeacherStatus.APPROVED)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.FORBIDDEN,
                            "Your teacher account is pending admin approval or has been rejected."
                    ));
            return new AuthResponse(teacher.getId(), user.getFirstName(), user.getLastName(), user.getPhone(), null, user.getRole());
        }

        if (user.getRole() == Role.ADMIN) {
            var admin = adminRepository.findByUserAccount_Id(user.getId())
                    .orElseThrow(this::invalidCredentials);
            return new AuthResponse(admin.getId(), user.getFirstName(), user.getLastName(), user.getPhone(), null, user.getRole());
        }

        throw invalidCredentials();
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(
            HttpStatus.UNAUTHORIZED,
            "Invalid phone number or password."
        );
    }

    private AuthResult result(UserAccount user, Long profileId, Student student) {
        String token = jwtService.generateToken(user.getId());
        AuthResponse response = new AuthResponse(
            profileId,
            user.getFirstName(),
            user.getLastName(),
            user.getPhone(),
            student == null ? null : student.getYear(),
            user.getRole()
        );
        return new AuthResult(token, response);
    }
}
