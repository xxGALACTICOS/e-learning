package e_learning.demo.Lesson.dtos;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonType;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Detailed lesson view including resolved material metadata (when available).")
public record LessonDetailResponse(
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
        @Schema(description = "Linked material ID.", example = "9f8e7d6c-5b4a-3210-fedc-ba0987654321")
        String materialId,
        @Schema(description = "Owning course ID.", example = "c254bc2f-8fec-4921-bffe-3a186fc3cfce")
        String courseId,
        @Schema(description = "S3 object key for the material (tutorial/attachment). Null if not available.", example = "courses/c254.../tutorials/uuid-intro.mp4")
        String objectKey,
        @Schema(description = "Stored/public material URL (may be null depending on storage configuration).", example = "https://amzn-s3-elearning.s3.eu-north-1.amazonaws.com/courses/.../intro.mp4")
        String url,
        @Schema(description = "Material MIME type (when known).", example = "video/mp4")
        String contentType,
        @Schema(description = "Material size in bytes (when known).", example = "104857600")
        Long sizeBytes,
        @Schema(description = "External URL for link-based lessons.", example = "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        String externalUrl,
        @Schema(description = "Lesson/article text content or homework metadata JSON.")
        String content,
        @Schema(description = "Whether the lesson is visible to students.", example = "true")
        boolean published) {

    public static LessonDetailResponse from(
            Lesson lesson,
            String objectKey,
            String url,
            String contentType,
            Long sizeBytes) {
        return new LessonDetailResponse(
                lesson.getId(),
                lesson.getName(),
                lesson.getDescription(),
                lesson.getType(),
                lesson.getSectionName(),
                lesson.getPosition(),
                lesson.getMaterialId(),
                lesson.getCourseId(),
                objectKey,
                url,
                contentType,
                sizeBytes,
                lesson.getExternalUrl(),
                lesson.getContent(),
                lesson.isPublished());
    }
}
