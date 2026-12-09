package e_learning.demo.Lesson;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonRepository extends JpaRepository<Lesson, String> {

    List<Lesson> findByCourseId(String courseId);
}
