package e_learning.demo.Course;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import e_learning.demo.constants.GradeEnum;

/**
 * Course lookups exclude soft-deleted rows ({@code deletedAt != null}) by default;
 * use the explicit {@code *DeletedAtIsNull} finders below.
 */
public interface CourseRepository extends JpaRepository<Course, String> {

    Optional<Course> findByIdAndDeletedAtIsNull(String id);

    boolean existsByIdAndDeletedAtIsNull(String id);

    Page<Course> findByDeletedAtIsNull(Pageable pageable);

    Page<Course> findByGradeAndDeletedAtIsNull(GradeEnum grade, Pageable pageable);

    Page<Course> findByTeacherIdAndDeletedAtIsNull(Long teacherId, Pageable pageable);

    Page<Course> findByTeacherIdAndGradeAndDeletedAtIsNull(Long teacherId, GradeEnum grade, Pageable pageable);

    List<Course> findByTeacherIdAndDeletedAtIsNull(Long teacherId);

    List<Course> findByStatusAndDeletedAtIsNullOrderByCreatedAtDesc(CourseStatus status);

    List<Course> findAllByDeletedAtIsNull();

    boolean existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNull(
            String name, GradeEnum grade, Long teacherId);

    boolean existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNullAndIdNot(
            String name, GradeEnum grade, Long teacherId, String id);

    long countByDeletedAtIsNull();

    @Query("select distinct c.grade from Course c where c.deletedAt is null order by c.grade")
    List<GradeEnum> findDistinctGrades();
}
