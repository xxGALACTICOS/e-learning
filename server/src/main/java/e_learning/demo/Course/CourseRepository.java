package e_learning.demo.Course;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import e_learning.demo.constants.GradeEnum;

public interface CourseRepository extends JpaRepository<Course, String> {
    Page<Course> findByGrade(GradeEnum grade, Pageable pageable);
}
