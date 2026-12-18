package e_learning.demo.accesscode;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.accesscode.dto.AccessCodeBatchResponse;
import e_learning.demo.accesscode.dto.AccessCodeResponse;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AccessCodeService {
    private static final SecureRandom RANDOM = new SecureRandom();
    // Ambiguous characters (0/O, 1/I/L) are intentionally excluded.
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 12;
    private static final int MAX_GENERATION_ATTEMPTS_PER_CODE = 50;
    public static final int MAX_CODES_PER_BATCH = 1000;

    private final AccessCodeRepository accessCodeRepository;
    private final StudentService studentService;
    private final EnrollmentService enrollmentService;
    private final CourseRepository courseRepository;

    @Transactional
    public EnrollmentResponse redeemCode(String phone, String courseId, String code) {
        String normalizedCourseId = courseId.trim();
        // Accept codes with dashes/spaces or in any letter case.
        String normalizedCode = normalizeCode(code);
        AccessCode accessCode = accessCodeRepository.findByCode(normalizedCode)
                .orElseThrow(() -> new EntityNotFoundException("Invalid access code."));

        if (!accessCode.getCourse().getId().equals(normalizedCourseId)) {
            throw new BadRequestException("Access code does not belong to this course.");
        }
        if (accessCode.getUsedBy() != null || accessCode.getUsedAt() != null) {
            throw new ConflictException("Access code has already been redeemed.");
        }
        if (accessCode.getExpiresAt() != null && accessCode.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Access code has expired.");
        }

        Student student = studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found."));
        EnrollmentResponse enrollment = enrollmentService.enroll(phone, normalizedCourseId);
        accessCode.setUsedBy(student);
        accessCode.setUsedAt(LocalDateTime.now());
        accessCodeRepository.save(accessCode);
        return enrollment;
    }

    /**
     * Generates {@code count} unique access codes for a course and returns the batch.
     */
    @Transactional
    public AccessCodeBatchResponse generateCodes(String courseId, int count) {
        if (count < 1 || count > MAX_CODES_PER_BATCH) {
            throw new BadRequestException(
                    "count must be between 1 and " + MAX_CODES_PER_BATCH + ".");
        }
        String normalizedCourseId = courseId.trim();
        Course course = courseRepository.findById(normalizedCourseId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Course not found: " + normalizedCourseId));

        String batchId = UUID.randomUUID().toString();
        List<AccessCode> newCodes = new ArrayList<>(count);
        Set<String> batchCodes = new HashSet<>();

        for (int i = 0; i < count; i++) {
            String code = generateUniqueCode(batchCodes);
            batchCodes.add(code);
            AccessCode accessCode = new AccessCode();
            accessCode.setCode(code);
            accessCode.setCourse(course);
            accessCode.setBatchId(batchId);
            newCodes.add(accessCode);
        }

        List<AccessCode> saved = accessCodeRepository.saveAllAndFlush(newCodes);
        LocalDateTime createdAt = saved.isEmpty() ? LocalDateTime.now() : saved.get(0).getCreatedAt();
        List<AccessCodeResponse> responses = saved.stream()
                .map(AccessCodeResponse::from)
                .toList();
        return new AccessCodeBatchResponse(batchId, course.getId(), createdAt, responses);
    }

    /**
     * Returns all access-code batches for a course, newest first.
     */
    @Transactional(readOnly = true)
    public List<AccessCodeBatchResponse> getBatchesByCourse(String courseId) {
        String normalizedCourseId = courseId.trim();
        if (!courseRepository.existsById(normalizedCourseId)) {
            throw new EntityNotFoundException("Course not found: " + normalizedCourseId);
        }

        List<AccessCode> codes = accessCodeRepository
                .findAllByCourse_IdOrderByCreatedAtDesc(normalizedCourseId);

        Map<String, List<AccessCode>> byBatch = codes.stream()
                .collect(Collectors.groupingBy(
                        code -> code.getBatchId() != null ? code.getBatchId() : "legacy",
                        LinkedHashMap::new,
                        Collectors.toList()));

        return byBatch.entrySet().stream()
                .map(entry -> {
                    List<AccessCode> batchCodes = entry.getValue();
                    AccessCode first = batchCodes.get(0);
                    return new AccessCodeBatchResponse(
                            entry.getKey(),
                            normalizedCourseId,
                            first.getCreatedAt(),
                            batchCodes.stream().map(AccessCodeResponse::from).toList());
                })
                .toList();
    }

    private String generateUniqueCode(Set<String> batchCodes) {
        for (int attempt = 0; attempt < MAX_GENERATION_ATTEMPTS_PER_CODE; attempt++) {
            String candidate = randomCode();
            if (!batchCodes.contains(candidate) && !accessCodeRepository.existsByCode(candidate)) {
                return candidate;
            }
        }
        throw new ConflictException("Could not generate a unique access code; please retry.");
    }

    private String randomCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    public static String normalizeCode(String code) {
        return code == null
                ? ""
                : code.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
    }
}
