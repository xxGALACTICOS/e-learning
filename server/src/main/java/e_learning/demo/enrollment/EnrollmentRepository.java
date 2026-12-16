package e_learning.demo.enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByStudent_IdAndCourse_Id(Long studentId, String courseId);
    List<Enrollment> findAllByStudent_Id(Long studentId);
    List<Enrollment> findAllByCourse_Id(String courseId);
    void deleteAllByCourse_Id(String courseId);
}
