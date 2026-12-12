package e_learning.demo.Lesson.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Partial update request for a lesson. Only non-null fields are applied. Lesson type/material is not changed by this endpoint.")
public record UpdateLessonRequest(
        @Schema(description = "New lesson title. If provided, must not be blank.", example = "Introduction to Algebra (Updated)", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String name,

        @Schema(description = "New lesson description. If provided, must not be blank.", example = "Updated lesson description.", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String description,

        @Schema(description = "New section/module name. If provided, must not be blank.", example = "Week 2", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        String sectionName,

        @Schema(description = "New lesson position/order. If provided, must be >= 1.", example = "2", minimum = "1", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        Integer position) {
}
