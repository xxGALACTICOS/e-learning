package e_learning.demo.enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByStudent_IdAndCourse_Id(Long studentId, String courseId);

    Optional<Enrollment> findByStudent_IdAndCourse_Id(Long studentId, String courseId);

    void deleteAllByStudent_Id(Long studentId);

    @Query("select e from Enrollment e join fetch e.course where e.student.id = :studentId order by e.enrolledAt desc")
    List<Enrollment> findAllByStudent_Id(@Param("studentId") Long studentId);

    @Query("""
            select e from Enrollment e
            join fetch e.student s
            join fetch s.userAccount
            join fetch e.course c
            where c.teacher.id = :teacherId
            order by e.enrolledAt desc
            """)
    List<Enrollment> findAllDetailedByTeacherId(@Param("teacherId") Long teacherId);

    @Query("""
            select e from Enrollment e
            join fetch e.student s
            join fetch s.userAccount
            join fetch e.course c
            order by e.enrolledAt desc
            """)
    List<Enrollment> findAllDetailed();

    List<Enrollment> findAllByCourse_Id(String courseId);
}
