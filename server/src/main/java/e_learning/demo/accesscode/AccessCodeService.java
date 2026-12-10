package e_learning.demo.accesscode;

import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.common.ConflictException;
import e_learning.demo.common.BadRequestException;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AccessCodeService {
    private final AccessCodeRepository accessCodeRepository;
    private final StudentService studentService;
    private final EnrollmentService enrollmentService;

    @Transactional
    public EnrollmentResponse redeemCode(String phone, String courseId, String code) {
        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        AccessCode accessCode = accessCodeRepository.findByCode(normalizedCode)
                .orElseThrow(() -> new EntityNotFoundException("Invalid access code."));

        if (!accessCode.getCourse().getId().equals(courseId)) {
            throw new BadRequestException("Access code does not belong to this course.");
        }
        if (accessCode.getUsedBy() != null) {
            throw new ConflictException("Access code already used.");
        }

        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found."));
        EnrollmentResponse enrollment = enrollmentService.enroll(phone, courseId);
        accessCode.setUsedBy(student);
        accessCode.setUsedAt(LocalDateTime.now());
        accessCodeRepository.save(accessCode);
        return enrollment;
    }
}