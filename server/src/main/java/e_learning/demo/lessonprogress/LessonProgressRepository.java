package e_learning.demo.lessonprogress;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    boolean existsByStudent_IdAndLesson_Id(Long studentId, String lessonId);
    long countByStudent_IdAndLesson_Course_Id(Long studentId, String courseId);
    List<LessonProgress> findAllByStudent_IdAndLesson_Course_Id(Long studentId, String courseId);

    void deleteAllByStudent_Id(Long studentId);

    @Query("""
            select lp.student.id, lp.lesson.course.id, count(lp), max(lp.completedAt)
            from LessonProgress lp
            where lp.lesson.course.id in :courseIds
            group by lp.student.id, lp.lesson.course.id
            """)
    List<Object[]> summarizeCompletedByCourseIds(@Param("courseIds") List<String> courseIds);

    @Modifying
    @Query(value = "INSERT INTO lesson_progress (student_id, lesson_id, completed_at) VALUES (:studentId, :lessonId, CURRENT_TIMESTAMP) ON CONFLICT (student_id, lesson_id) DO NOTHING", nativeQuery = true)
    int insertIfAbsent(@Param("studentId") Long studentId, @Param("lessonId") String lessonId);
}
