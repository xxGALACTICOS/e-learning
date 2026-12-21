package e_learning.demo.Course;

import e_learning.demo.constants.GradeEnum;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends JpaRepository<Course, String> {
    @Override
    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByGrade(GradeEnum grade, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByStatus(CourseStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByGradeAndStatus(GradeEnum grade, CourseStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByTeacher_Id(Long teacherId, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByTeacher_IdAndGrade(Long teacherId, GradeEnum grade, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByTeacher_IdAndStatus(Long teacherId, CourseStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"teacher", "teacher.userAccount"})
    Page<Course> findByTeacher_IdAndGradeAndStatus(
            Long teacherId, GradeEnum grade, CourseStatus status, Pageable pageable);

    List<Course> findAllByTeacher_Id(Long teacherId);

    List<Course> findAllByTeacher_IdAndStatus(Long teacherId, CourseStatus status);

    long countByStatus(CourseStatus status);

    @Query("select c.teacher.id, count(c) from Course c where c.status = :status and c.teacher is not null group by c.teacher.id")
    List<Object[]> countCoursesByTeacherAndStatus(@Param("status") CourseStatus status);

    @Query("select distinct c.grade from Course c order by c.grade")
    List<GradeEnum> findDistinctGrades();
}
