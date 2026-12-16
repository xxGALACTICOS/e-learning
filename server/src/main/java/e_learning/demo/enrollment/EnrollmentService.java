package e_learning.demo.enrollment;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import e_learning.demo.common.ConflictException;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EnrollmentService {
    private final EnrollmentRepository enrollmentRepository;
    private final StudentService studentService;
    private final CourseRepository courseRepository;

    // Call only after access code or payment has been verified.
    @Transactional
    public EnrollmentResponse enroll(String phone, String courseId) {
        Student student = getStudent(phone);
        Course course = courseRepository.findByIdAndDeletedAtIsNull(courseId)
            .orElseThrow(() -> new EntityNotFoundException("Course not found: " + courseId));
        if (enrollmentRepository.existsByStudent_IdAndCourse_Id(student.getId(), courseId)) {
            throw new ConflictException("Student is already enrolled in this course.");
        }
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        return toResponse(enrollmentRepository.saveAndFlush(enrollment));
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(String phone) {
        return enrollmentRepository.findAllByStudent_Id(getStudent(phone).getId())
                .stream()
                .filter(enrollment -> enrollment.getCourse() != null && !enrollment.getCourse().isDeleted())
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public boolean isEnrolled(String phone, String courseId) {
        return courseRepository.existsByIdAndDeletedAtIsNull(courseId)
                && enrollmentRepository.existsByStudent_IdAndCourse_Id(getStudent(phone).getId(), courseId);
    }

    @Transactional(readOnly = true)
    public boolean isEnrolled(Long studentId, String courseId) {
        return studentId != null
                && courseRepository.existsByIdAndDeletedAtIsNull(courseId)
                && enrollmentRepository.existsByStudent_IdAndCourse_Id(studentId, courseId);
    }

    public void requireEnrollment(String phone, String courseId) {
        if (!isEnrolled(phone, courseId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Student is not enrolled in this course.");
        }
    }

    public void requireEnrollment(Long studentId, String courseId) {
        if (studentId == null || !isEnrolled(studentId, courseId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Student is not enrolled in this course.");
        }
    }

    private Student getStudent(String phone) {
        return studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
    }

    private EnrollmentResponse toResponse(Enrollment enrollment) {
        Course course = enrollment.getCourse();
        return new EnrollmentResponse(enrollment.getId(), course.getId(),
                course.getName(), course.getCoverImage(), course.getGrade(),
                enrollment.getEnrolledAt());
    }
}
