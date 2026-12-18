package e_learning.demo.homeworksubmission;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HomeworkSubmissionRepository extends JpaRepository<HomeworkSubmission, Long> {

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch s.userAccount
            join fetch hs.lesson l
            left join fetch l.section
            join fetch hs.course c
            where s.id = :studentId and l.id = :lessonId
            """)
    Optional<HomeworkSubmission> findDetailedByStudentIdAndLessonId(
            @Param("studentId") Long studentId,
            @Param("lessonId") String lessonId);

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch s.userAccount
            join fetch hs.lesson l
            left join fetch l.section
            join fetch hs.course c
            where hs.id = :id
            """)
    Optional<HomeworkSubmission> findDetailedById(@Param("id") Long id);

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch s.userAccount
            join fetch hs.lesson l
            left join fetch l.section
            join fetch hs.course c
            where c.teacher.id = :teacherId
              and (:courseId is null or c.id = :courseId)
              and (:status is null or hs.status = :status)
            order by hs.submittedAt desc
            """)
    List<HomeworkSubmission> findDetailedForTeacher(
            @Param("teacherId") Long teacherId,
            @Param("courseId") String courseId,
            @Param("status") HomeworkSubmissionStatus status);

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch s.userAccount
            join fetch hs.lesson l
            left join fetch l.section
            join fetch hs.course c
            where (:courseId is null or c.id = :courseId)
              and (:status is null or hs.status = :status)
            order by hs.submittedAt desc
            """)
    List<HomeworkSubmission> findDetailedForAdmin(
            @Param("courseId") String courseId,
            @Param("status") HomeworkSubmissionStatus status);

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch s.userAccount
            join fetch hs.lesson l
            left join fetch l.section
            join fetch hs.course c
            where s.id = :studentId
            order by hs.submittedAt desc
            """)
    List<HomeworkSubmission> findDetailedByStudentId(@Param("studentId") Long studentId);

    @Query("""
            select hs from HomeworkSubmission hs
            join fetch hs.student s
            join fetch hs.course c
            where c.id in :courseIds
            """)
    List<HomeworkSubmission> findAllByCourseIdIn(@Param("courseIds") List<String> courseIds);

    List<HomeworkSubmission> findAllByStudent_Id(Long studentId);

    void deleteAllByStudent_Id(Long studentId);
}
