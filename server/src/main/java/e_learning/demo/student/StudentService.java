package e_learning.demo.student;

import e_learning.demo.student.dto.StudentResponse;
import e_learning.demo.student.dto.UpdateStudentProfileRequest;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class StudentService {
    private final StudentRepository studentRepository;
    private final UserAccountRepository userRepository;

    public Student createStudent(Student student) {
        return studentRepository.save(student);
    }

    public Optional<Student> findByPhone(String phone) {
        return studentRepository.findByUserAccount_PhoneAndUserAccount_DeletedAtIsNull(phone);
    }

    public boolean existsByPhone(String phone) {
        return studentRepository.existsByUserAccount_Phone(phone);
    }

    public StudentResponse getProfile(String phone) {
        Student student = studentRepository.findByUserAccount_PhoneAndUserAccount_DeletedAtIsNull(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));

        return toResponse(student);
    }

    @Transactional
    public StudentResponse updateProfile(String phone, UpdateStudentProfileRequest request) {
        Student student = this.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
        UserAccount user = student.getUserAccount();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student account has no user profile.");
        }

        if (request.firstName() != null && !request.firstName().isBlank()) {
            user.setFirstName(request.firstName().trim());
        }
        if (request.lastName() != null && !request.lastName().isBlank()) {
            user.setLastName(request.lastName().trim());
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            String nextPhone = request.phone().trim();
            if (!nextPhone.equals(user.getPhone()) && this.userRepository.existsByPhone(nextPhone)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This phone number is already registered.");
            }
            user.setPhone(nextPhone);
        }
        if (request.year() != null) {
            student.setYear(request.year());
        }

        this.userRepository.save(user);
        Student saved = this.studentRepository.save(student);
        return toResponse(saved);
    }

    private StudentResponse toResponse(Student student) {
        return new StudentResponse(
                student.getId(),
                student.getUserAccount().getFirstName(),
                student.getUserAccount().getLastName(),
                student.getUserAccount().getPhone(),
                student.getYear()
        );
    }
}
