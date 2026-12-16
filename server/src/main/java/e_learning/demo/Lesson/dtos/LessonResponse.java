package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonType;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Lesson summary returned in course lesson lists and after create/update.")
public record LessonResponse(
        @Schema(description = "Lesson ID (UUID).", example = "a1b2c3d4-e5f6-7890-abcd-ef1234567890")
        String id,
        @Schema(description = "Lesson title.", example = "Introduction to Algebra")
        String name,
        @Schema(description = "Lesson description.", example = "Covers variables and basic equations.")
        String description,
        @Schema(description = "Lesson type.", example = "TUTORIAL")
        LessonType type,
        @Schema(description = "Section/module name.", example = "Week 1")
        String sectionName,
        @Schema(description = "Lesson position/order within the course.", example = "1")
        Integer position,
        @Schema(description = "Linked material ID (tutorial/attachment/quiz material depending on type).", example = "9f8e7d6c-5b4a-3210-fedc-ba0987654321")
        String materialId,
        @Schema(description = "Owning course ID.", example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
        String courseId,
        @Schema(description = "External URL for link-based lessons.", example = "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        String externalUrl,
        @Schema(description = "Article/lesson text content or homework metadata JSON.")
        String content,
        @Schema(description = "Whether the lesson is visible to students.", example = "true")
        boolean published) {

    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(
                lesson.getId(),
                lesson.getName(),
                lesson.getDescription(),
                lesson.getType(),
                lesson.getSectionName(),
                lesson.getPosition(),
                lesson.getMaterialId(),
                lesson.getCourseId(),
                lesson.getExternalUrl(),
                lesson.getContent(),
                lesson.isPublished());
    }
}
