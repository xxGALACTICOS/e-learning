package e_learning.demo.Course;

import java.util.List;

import org.springframework.stereotype.Service;

import e_learning.demo.Course.dtos.CreateCourseRequest;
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

    public List<Course> getAllCourses() {
        return this.courseRepository.findAll();
    }

    public void deleteCourse(String id) {
        if (!this.courseRepository.existsById(id)) {
            throw new EntityNotFoundException("Course not found: " + id);
        }
        this.courseRepository.deleteById(id);
    }
}
