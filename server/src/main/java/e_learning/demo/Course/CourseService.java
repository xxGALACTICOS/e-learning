package e_learning.demo.Course;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Course.dtos.UpdateCourseRequest;
import e_learning.demo.constants.GradeEnum;
import jakarta.persistence.EntityNotFoundException;

@Service
public class CourseService {

    private final CourseRepository courseRepository;

    public CourseService(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    public Course createCourse(CreateCourseRequest request) {
        Course course = new Course(
                request.name(),
                request.description(),
                request.grade(),
                request.price(),
                request.coverImage());
        return this.courseRepository.save(course);
    }

    public Course getCourseById(String id) {
        return this.courseRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + id));
    }

    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (grade != null) {
            return this.courseRepository.findByGrade(grade, pageable);
        }
        return this.courseRepository.findAll(pageable);
    }

    @Transactional
    public Course updateCourse(String id, UpdateCourseRequest request) {
        Course course = getCourseById(id);

        if (request.name() != null) {
            if (!StringUtils.hasText(request.name())) {
                throw new IllegalArgumentException("name must not be blank");
            }
            course.setName(request.name().trim());
        }
        if (request.description() != null) {
            if (!StringUtils.hasText(request.description())) {
                throw new IllegalArgumentException("description must not be blank");
            }
            course.setDescription(request.description().trim());
        }
        if (request.grade() != null) {
            course.setGrade(request.grade());
        }
        if (request.price() != null) {
            if (request.price() < 0) {
                throw new IllegalArgumentException("price must be >= 0");
            }
            course.setPrice(request.price());
        }
        if (request.coverImage() != null) {
            course.setCoverImage(request.coverImage());
        }

        return this.courseRepository.save(course);
    }

    public void deleteCourse(String id) {
        if (!this.courseRepository.existsById(id)) {
            throw new EntityNotFoundException("Course not found: " + id);
        }
        this.courseRepository.deleteById(id);
    }
}
