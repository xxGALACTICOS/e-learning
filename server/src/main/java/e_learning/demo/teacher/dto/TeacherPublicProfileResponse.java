package e_learning.demo.teacher.dto;

import e_learning.demo.constants.SubjectEnum;
import java.util.List;

/** Public-facing instructor profile and published courses. Excludes phone and account metadata. */
public record TeacherPublicProfileResponse(
        Long id,
        String firstName,
        String lastName,
        String specialization,
        String bio,
        SubjectEnum subject,
        String profileImageUrl,
        List<TeachingDetailGroupDto> teachingDetails,
        List<TeacherPublicCourseSummary> courses
) {
}
