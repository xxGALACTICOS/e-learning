package e_learning.demo.teacher;

import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.admin.dto.TeacherStudentResponse;
import e_learning.demo.enrollment.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TeacherStudentsService {

    private final CourseAuthorizationService courseAuthorizationService;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional(readOnly = true)
    public List<TeacherStudentResponse> getStudentsForTeacherUser(Long userId) {
        Teacher teacher = courseAuthorizationService.resolveApprovedTeacher(userId);
        return enrollmentRepository.findAllDetailedByTeacherId(teacher.getId())
                .stream()
                .map(enrollment -> {
                    var student = enrollment.getStudent();
                    var account = student.getUserAccount();
                    var course = enrollment.getCourse();
                    return new TeacherStudentResponse(
                            student.getId(),
                            account.getFirstName(),
                            account.getLastName(),
                            account.getPhone(),
                            student.getYear(),
                            course.getId(),
                            course.getName(),
                            enrollment.getEnrolledAt());
                })
                .toList();
    }
}
