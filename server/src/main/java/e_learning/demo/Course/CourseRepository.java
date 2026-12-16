package e_learning.demo.Course;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

import org.springframework.data.jpa.repository.Query;

import e_learning.demo.constants.GradeEnum;

public interface CourseRepository extends JpaRepository<Course, String> {
    Page<Course> findByGrade(GradeEnum grade, Pageable pageable);

    @Query("select distinct c.grade from Course c order by c.grade")
    List<GradeEnum> findDistinctGrades();
}
