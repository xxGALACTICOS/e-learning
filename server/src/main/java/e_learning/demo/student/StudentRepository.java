package e_learning.demo.student;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByUserAccount_PhoneAndUserAccount_DeletedAtIsNull(String phone);

    boolean existsByUserAccount_Phone(String phone);
}
