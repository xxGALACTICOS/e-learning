package e_learning.demo.teacher;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeacherRepository extends JpaRepository<Teacher, Long> {

    Optional<Teacher> findByUserAccount_Id(Long userId);

    Optional<Teacher> findByUserAccount_IdAndStatus(Long userId, TeacherStatus status);

    Optional<Teacher> findByUserAccount_PhoneAndUserAccount_DeletedAtIsNull(String phone);

    List<Teacher> findAllByStatus(TeacherStatus status);

    List<Teacher> findAllByStatusAndUserAccount_DeletedAtIsNullOrderByIdAsc(TeacherStatus status);

    Optional<Teacher> findByIdAndStatusAndUserAccount_DeletedAtIsNull(Long id, TeacherStatus status);

    long countByStatusAndUserAccount_DeletedAtIsNull(TeacherStatus status);
}