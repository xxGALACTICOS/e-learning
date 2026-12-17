package e_learning.demo.teacher.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record TeachingDetailGroupDto(
        @NotBlank @Size(max = 80) String title,
        List<@NotBlank @Size(max = 80) String> badges
) {
}
