package e_learning.demo.teacher;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.teacher.dto.TeacherDirectoryResponse;
import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherPublicCourseSummary;
import e_learning.demo.teacher.dto.TeacherPublicProfileResponse;
import e_learning.demo.teacher.dto.TeachingDetailGroupDto;
import e_learning.demo.teacher.dto.UpdateTeacherProfileRequest;
import e_learning.demo.user.UserAccount;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final CourseRepository courseRepository;
    private final TeacherAvatarStorageService avatarStorageService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<TeacherDirectoryResponse> getPublicDirectory() {
        Map<Long, Long> courseCounts = new HashMap<>();
        for (Object[] row : courseRepository.countCoursesByTeacherAndStatus(CourseStatus.PUBLISHED)) {
            courseCounts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return teacherRepository
                .findAllByStatusAndUserAccount_DeletedAtIsNullOrderByIdAsc(TeacherStatus.APPROVED)
                .stream()
                .map(teacher -> new TeacherDirectoryResponse(
                        teacher.getId(),
                        teacher.getUserAccount().getFirstName(),
                        teacher.getUserAccount().getLastName(),
                        teacher.getSpecialization(),
                        teacher.getBio(),
                        teacher.getSubject(),
                        teacher.getProfileImageUrl(),
                        courseCounts.getOrDefault(teacher.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public TeacherPublicProfileResponse getPublicProfile(Long teacherId) {
        Teacher teacher = teacherRepository
                .findByIdAndStatusAndUserAccount_DeletedAtIsNull(teacherId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Teacher not found."));

        List<TeacherPublicCourseSummary> courses = courseRepository
                .findAllByTeacher_IdAndStatus(teacher.getId(), CourseStatus.PUBLISHED)
                .stream()
                .map(this::toPublicCourseSummary)
                .toList();

        UserAccount user = teacher.getUserAccount();
        return new TeacherPublicProfileResponse(
                teacher.getId(),
                user.getFirstName(),
                user.getLastName(),
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getSubject(),
                teacher.getProfileImageUrl(),
                readTeachingDetails(teacher.getTeachingDetailsJson()),
                courses);
    }

    @Transactional(readOnly = true)
    public TeacherProfileResponse getProfile(Long userId) {
        Teacher teacher = teacherRepository.findByUserAccount_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Teacher profile not found."));
        return toProfileResponse(teacher);
    }

    @Transactional
    public TeacherProfileResponse updateMyProfile(Long userId, UpdateTeacherProfileRequest request) {
        Teacher teacher = getApprovedTeacherByUserId(userId);

        if (request.specialization() != null) {
            String trimmed = request.specialization().trim();
            teacher.setSpecialization(trimmed.isEmpty() ? null : trimmed);
        }
        if (request.bio() != null) {
            String trimmed = request.bio().trim();
            teacher.setBio(trimmed.isEmpty() ? null : trimmed);
        }
        if (request.profileImageUrl() != null) {
            String trimmed = request.profileImageUrl().trim();
            if (trimmed.isEmpty()) {
                teacher.setProfileImageUrl(null);
            } else {
                validateImageUrl(trimmed);
                teacher.setProfileImageUrl(trimmed);
            }
        }
        if (request.teachingDetails() != null) {
            List<TeachingDetailGroupDto> sanitized = request.teachingDetails().stream()
                    .filter(g -> g != null && StringUtils.hasText(g.title()))
                    .map(g -> new TeachingDetailGroupDto(
                            g.title().trim(),
                            g.badges() == null
                                    ? List.of()
                                    : g.badges().stream()
                                            .filter(StringUtils::hasText)
                                            .map(String::trim)
                                            .distinct()
                                            .toList()))
                    .filter(g -> !g.badges().isEmpty())
                    .toList();
            teacher.setTeachingDetailsJson(writeTeachingDetails(sanitized));
        }

        Teacher saved = teacherRepository.saveAndFlush(teacher);
        return toProfileResponse(saved);
    }

    @Transactional
    public TeacherProfileResponse uploadMyAvatar(Long userId, MultipartFile file) {
        Teacher teacher = getApprovedTeacherByUserId(userId);
        String oldKey = teacher.getAvatarStorageKey();

        TeacherAvatarStorageService.StoredAvatar stored = avatarStorageService.store(teacher.getId(), file);
        teacher.setAvatarStorageKey(stored.storageKey());
        teacher.setAvatarContentType(stored.contentType());
        teacher.setProfileImageUrl("/api/v1/teachers/" + teacher.getId() + "/avatar?v=" + System.currentTimeMillis());

        Teacher saved = teacherRepository.saveAndFlush(teacher);
        if (oldKey != null && !oldKey.equals(stored.storageKey())) {
            avatarStorageService.deleteQuietly(oldKey);
        }
        return toProfileResponse(saved);
    }

    @Transactional(readOnly = true)
    public AvatarDownload loadPublicAvatar(Long teacherId) {
        Teacher teacher = teacherRepository
                .findByIdAndStatusAndUserAccount_DeletedAtIsNull(teacherId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));

        if (!StringUtils.hasText(teacher.getAvatarStorageKey())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher avatar not found.");
        }
        Resource resource = avatarStorageService.loadAsResource(teacher.getAvatarStorageKey());
        String contentType = StringUtils.hasText(teacher.getAvatarContentType())
                ? teacher.getAvatarContentType()
                : "image/png";
        return new AvatarDownload(resource, contentType);
    }

    @Transactional(readOnly = true)
    public Teacher getApprovedTeacherByUserId(Long userId) {
        return teacherRepository.findByUserAccount_IdAndStatus(userId, TeacherStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Teacher account is not approved."));
    }

    private TeacherProfileResponse toProfileResponse(Teacher teacher) {
        UserAccount user = teacher.getUserAccount();
        return new TeacherProfileResponse(
                teacher.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                teacher.getSpecialization(),
                teacher.getBio(),
                teacher.getSubject(),
                teacher.getProfileImageUrl(),
                readTeachingDetails(teacher.getTeachingDetailsJson()),
                teacher.getStatus());
    }

    private TeacherPublicCourseSummary toPublicCourseSummary(Course course) {
        return new TeacherPublicCourseSummary(
                course.getId(),
                course.getName(),
                course.getDescription(),
                course.getGrade(),
                course.getPrice(),
                course.getCoverImage(),
                course.getSubject());
    }

    private void validateImageUrl(String url) {
        boolean safe = url.startsWith("https://")
                || url.startsWith("http://")
                || url.startsWith("/api/v1/teachers/")
                || url.startsWith("/images/");
        if (!safe) {
            throw new BadRequestException("Profile image URL must start with http://, https://, or a valid uploaded image path.");
        }
    }

    private List<TeachingDetailGroupDto> readTeachingDetails(String json) {
        if (!StringUtils.hasText(json)) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<TeachingDetailGroupDto>>() {});
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private String writeTeachingDetails(List<TeachingDetailGroupDto> groups) {
        try {
            return objectMapper.writeValueAsString(groups);
        } catch (Exception ex) {
            throw new IllegalStateException("Could not serialize teaching details.", ex);
        }
    }

    public record AvatarDownload(Resource resource, String contentType) {}
}
