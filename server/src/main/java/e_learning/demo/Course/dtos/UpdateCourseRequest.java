package e_learning.demo.Course.dtos;

import e_learning.demo.Course.CourseStatus;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Partial update request for a course. Only non-null fields are applied.")
public record UpdateCourseRequest(
        @Schema(description = "New course title. If provided, must not be blank.", example = "Algebra 101 (Updated)", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String name,

        @Schema(description = "New course description. If provided, must not be blank.", example = "Updated description.", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String description,

        @Schema(description = "New target grade.", example = "SEC_2", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        GradeEnum grade,

        @Schema(description = "New price (integer). If provided, must be >= 0.", example = "200", minimum = "0", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        Integer price,

        @Schema(description = "New cover image URL/path. Set to a new value to replace; omit (null) to keep existing.", example = "https://cdn.example.com/covers/algebra-v2.png", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String coverImage,

        @Schema(description = "New course subject.", example = "MATHEMATICS", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        SubjectEnum subject,

        @Schema(description = "New course publish status.", example = "PUBLISHED", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        CourseStatus status,

        @Schema(description = "New catalog code.", example = "MTH-S1-01", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String code) {
}
