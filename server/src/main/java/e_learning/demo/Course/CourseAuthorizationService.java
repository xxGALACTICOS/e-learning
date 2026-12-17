package e_learning.demo.Course;

import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.user.Role;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Central service-layer enforcement for teacher course ownership and admin override.
 */
@Service
public class CourseAuthorizationService {

    private final CourseRepository courseRepository;
    private final TeacherRepository teacherRepository;

    public CourseAuthorizationService(CourseRepository courseRepository, TeacherRepository teacherRepository) {
        this.courseRepository = courseRepository;
        this.teacherRepository = teacherRepository;
    }

    @Transactional(readOnly = true)
    public Teacher resolveApprovedTeacher(Long userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher account is not approved.");
        }
        return teacherRepository.findByUserAccount_IdAndStatus(userId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Teacher account is not approved."));
    }

    @Transactional(readOnly = true)
    public Course requireCanManageCourse(AuthenticatedUser actor, String courseId) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + courseId));

        if (actor.role() == Role.ADMIN) {
            return course;
        }

        Teacher teacher = resolveApprovedTeacher(actor.id());
        Long ownerId = course.getTeacherId();
        if (ownerId == null || !ownerId.equals(teacher.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to access or modify this course.");
        }
        return course;
    }

    @Transactional(readOnly = true)
    public Teacher resolveOwnerForCreate(AuthenticatedUser actor, Long requestedTeacherId) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        if (actor.role() == Role.TEACHER) {
            return resolveApprovedTeacher(actor.id());
        }
        if (requestedTeacherId == null) {
            return null;
        }
        return teacherRepository.findById(requestedTeacherId)
                .orElseThrow(() -> new EntityNotFoundException("Teacher not found: " + requestedTeacherId));
    }

    @Transactional(readOnly = true)
    public Teacher resolveOwnerForAdminReassign(Long teacherId) {
        return teacherRepository.findById(teacherId)
                .orElseThrow(() -> new EntityNotFoundException("Teacher not found: " + teacherId));
    }
}
