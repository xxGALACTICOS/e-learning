package e_learning.demo.Course;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SectionRepository extends JpaRepository<Section, String> {
    List<Section> findByCourse_IdOrderByPositionAsc(String courseId);
    Optional<Section> findByIdAndCourse_Id(String id, String courseId);
    Optional<Section> findByCourse_IdAndNameIgnoreCase(String courseId, String name);
    boolean existsByCourse_IdAndNameIgnoreCase(String courseId, String name);
}
