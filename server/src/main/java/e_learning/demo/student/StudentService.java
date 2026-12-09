package e_learning.demo.student;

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
        return studentRepository.findByPhone(phone);
    }

    public boolean existsByPhone(String phone) {
        return studentRepository.existsByPhone(phone);
    }
}
