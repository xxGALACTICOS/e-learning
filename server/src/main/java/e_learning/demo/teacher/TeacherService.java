package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherRegisterRequest;
import e_learning.demo.teacher.dto.TeacherRegistrationResponse;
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
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public TeacherRegistrationResponse register(TeacherRegisterRequest request) {
        String phone = request.getPhone().trim();
        String email = request.getEmail() == null || request.getEmail().isBlank()
                ? null : request.getEmail().trim().toLowerCase();

        if (userRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This phone number is already registered.");
        }
        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This email is already registered.");
        }

        UserAccount user = new UserAccount();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhone(phone);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.TEACHER);

        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSpecialization(request.getSpecialization());
        teacher.setBio(request.getBio());
        teacher.setStatus(TeacherStatus.PENDING);

        Teacher saved = teacherRepository.save(teacher);
        return new TeacherRegistrationResponse(
                saved.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getEmail(),
                saved.getStatus(),
                "Your registration has been submitted and is waiting for admin approval."
        );
    }

    @Transactional(readOnly = true)
    public TeacherProfileResponse getProfile(Long userId) {
        Teacher teacher = teacherRepository.findByUserAccount_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Teacher profile not found."));

        UserAccount user = teacher.getUserAccount();
        return new TeacherProfileResponse(
                teacher.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getEmail(),
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public Teacher getApprovedTeacherByUserId(Long userId) {
        return teacherRepository.findByUserAccount_IdAndStatus(userId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Teacher account is not approved."));
    }
}
