package e_learning.demo.teacher.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;

public record UpdateTeacherProfileRequest(
        @Size(max = 120, message = "Specialization must be 120 characters or fewer.")
        String specialization,
        @Size(max = 1000, message = "Bio must be 1000 characters or fewer.")
        String bio,
        @Size(max = 500, message = "Profile image URL must be 500 characters or fewer.")
        String profileImageUrl,
        List<@Valid TeachingDetailGroupDto> teachingDetails
) {
}
