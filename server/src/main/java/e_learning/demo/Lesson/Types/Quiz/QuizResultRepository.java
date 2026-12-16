package e_learning.demo.Lesson.Types.Quiz;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface QuizResultRepository extends JpaRepository<QuizResult, Long> {
    boolean existsByStudent_IdAndLesson_Id(Long studentId, String lessonId);
    Optional<QuizResult> findByStudent_IdAndLesson_Id(Long studentId, String lessonId);
    List<QuizResult> findAllByStudent_Id(Long studentId);
    List<QuizResult> findAllByStudent_IdAndLesson_Course_Id(Long studentId, String courseId);

    void deleteAllByLesson_Id(String lessonId);

    void deleteAllByLesson_Course_Id(String courseId);
}
