package e_learning.demo.Lesson.Types.Quiz;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface QuizResultRepository extends JpaRepository<QuizResult, Long> {
    boolean existsByStudent_IdAndLesson_Id(Long studentId, String lessonId);
    Optional<QuizResult> findByStudent_IdAndLesson_Id(Long studentId, String lessonId);
    List<QuizResult> findAllByStudent_Id(Long studentId);
    List<QuizResult> findAllByStudent_IdAndLesson_Course_Id(Long studentId, String courseId);
    void deleteAllByStudent_Id(Long studentId);

    @Query("""
            select r from QuizResult r
            join fetch r.lesson l
            join fetch l.course c
            where r.student.id = :studentId
            order by r.submittedAt desc
            """)
    List<QuizResult> findAllDetailedByStudentId(@Param("studentId") Long studentId);

    @Query("""
            select r from QuizResult r
            join fetch r.student s
            join fetch r.lesson l
            join fetch l.course c
            where c.id in :courseIds
            """)
    List<QuizResult> findAllByCourseIdIn(@Param("courseIds") List<String> courseIds);
}
