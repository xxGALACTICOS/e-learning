package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherDirectoryResponse;
import e_learning.demo.user.UserAccount;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class TeacherService {

    private final TeacherRepository teacherRepository;

    @Transactional(readOnly = true)
    public List<TeacherDirectoryResponse> getPublicDirectory() {
        return teacherRepository
                .findAllByStatusAndUserAccount_DeletedAtIsNullOrderByIdAsc(TeacherStatus.APPROVED)
                .stream()
                .map(teacher -> new TeacherDirectoryResponse(
                        teacher.getId(),
                        teacher.getUserAccount().getFirstName(),
                        teacher.getUserAccount().getLastName(),
                        teacher.getSpecialization(),
                        teacher.getBio(),
                        teacher.getSubject()))
                .toList();
    }

    @Transactional(readOnly = true)
    public TeacherProfileResponse getProfile(Long userId) {
        Teacher teacher = teacherRepository.findByUserAccount_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Teacher profile not found."));

        UserAccount user = teacher.getUserAccount();
        return new TeacherProfileResponse(
                teacher.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public Teacher getApprovedTeacherByUserId(Long userId) {
        return teacherRepository.findByUserAccount_IdAndStatus(userId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Teacher account is not approved."));
    }
}
