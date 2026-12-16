package e_learning.demo.Course.dtos;

import e_learning.demo.Course.CourseStatus;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.constants.SubjectEnum;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Request body for creating a course.")
public record CreateCourseRequest(
        @Schema(description = "Course title. Must be unique per grade (course name + grade is unique).", example = "Algebra 101", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "Human-readable course description.", example = "Foundational algebra for secondary students.", requiredMode = Schema.RequiredMode.REQUIRED)
        String description,

        @Schema(description = "Target academic grade for the course.", example = "SEC_1", requiredMode = Schema.RequiredMode.REQUIRED)
        GradeEnum grade,

        @Schema(description = "Course price in the smallest currency unit used by the platform (integer).", example = "150", requiredMode = Schema.RequiredMode.REQUIRED)
        Integer price,

        @Schema(description = "Optional cover image URL/path.", example = "https://cdn.example.com/covers/algebra.png", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String coverImage,

        @Schema(description = "Optional course subject.", example = "MATHEMATICS", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        SubjectEnum subject,

        @Schema(description = "Optional course publish status.", example = "PUBLISHED", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        CourseStatus status,

        @Schema(description = "Optional catalog code.", example = "MTH-S1-01", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String code) {
}
