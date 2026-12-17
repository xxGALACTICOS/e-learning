package e_learning.demo.Lesson;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonRepository extends JpaRepository<Lesson, String> {

    List<Lesson> findByCourseIdOrderByPositionAsc(String courseId);

    Optional<Lesson> findByIdAndCourseId(String id, String courseId);

    boolean existsBySection_Id(String sectionId);
}
