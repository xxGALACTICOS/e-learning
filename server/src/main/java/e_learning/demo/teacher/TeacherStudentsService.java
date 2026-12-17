package e_learning.demo.teacher;

import e_learning.demo.admin.dto.TeacherStudentResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TeacherStudentsService {

    private final TeacherRepository teacherRepository;

    @Transactional(readOnly = true)
    public List<TeacherStudentResponse> getStudentsForTeacherUser(Long userId) {
        teacherRepository.findByUserAccount_IdAndStatus(userId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher account is not approved."));
        // No teacher-course ownership relation exists in the schema yet, so cannot determine which courses/students belong to this teacher.
        return List.of();
    }
}
