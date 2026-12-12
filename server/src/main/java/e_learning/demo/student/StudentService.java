package e_learning.demo.student;

import e_learning.demo.student.dto.StudentResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class StudentService {
    private final StudentRepository studentRepository;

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

        return new StudentResponse(
                student.getId(),
                student.getUserAccount().getFirstName(),
                student.getUserAccount().getLastName(),
                student.getUserAccount().getPhone(),
                student.getYear()
        );
    }
}
