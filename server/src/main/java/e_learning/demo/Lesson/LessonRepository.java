package e_learning.demo.Lesson;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LessonRepository extends JpaRepository<Lesson, String> {

    List<Lesson> findByCourseIdOrderByPositionAsc(String courseId);

    Optional<Lesson> findByIdAndCourseId(String id, String courseId);

    boolean existsBySection_Id(String sectionId);

    @Query("select l.course.id, count(l) from Lesson l where l.course.id in :courseIds group by l.course.id")
    List<Object[]> countLessonsByCourseIds(@Param("courseIds") List<String> courseIds);
}
