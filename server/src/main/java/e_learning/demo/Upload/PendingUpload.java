package e_learning.demo.Upload;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import e_learning.demo.Lesson.LessonType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pending_uploads")
public class PendingUpload {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "object_key", nullable = false, unique = true)
    private String objectKey;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "course_id", nullable = false)
    private String courseId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LessonType type;

    @Column(name = "lesson_name", nullable = false)
    private String lessonName;

    @Column(name = "lesson_description", nullable = false)
    private String lessonDescription;

    @Column(name = "section_id", nullable = true)
    private String sectionId;

    @Column(nullable = false)
    private Integer position;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UploadStatus status = UploadStatus.PENDING;

    @Column(name = "material_id")
    private String materialId;

    @Column(name = "lesson_id")
    private String lessonId;

    @Column(name = "target_lesson_id")
    private String targetLessonId;

    private String etag;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    protected PendingUpload() {
    }

    public PendingUpload(String objectKey,
            String fileName,
            String contentType,
            Long sizeBytes,
            String courseId,
            LessonType type,
            String lessonName,
            String lessonDescription,
            String sectionId,
            Integer position,
            String targetLessonId) {
        this.objectKey = objectKey;
        this.fileName = fileName;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.courseId = courseId;
        this.type = type;
        this.lessonName = lessonName;
        this.lessonDescription = lessonDescription;
        this.sectionId = sectionId;
        this.position = position;
        this.targetLessonId = targetLessonId;
        this.status = UploadStatus.PENDING;
    }

    public void confirm(String materialId, String lessonId, String etag) {
        this.status = UploadStatus.CONFIRMED;
        this.materialId = materialId;
        this.lessonId = lessonId;
        this.etag = etag;
        this.confirmedAt = LocalDateTime.now();
    }

    public boolean isConfirmed() {
        return this.status == UploadStatus.CONFIRMED;
    }

    public String getId() {
        return id;
    }

    public String getObjectKey() {
        return objectKey;
    }

    public String getFileName() {
        return fileName;
    }

    public String getContentType() {
        return contentType;
    }

    public Long getSizeBytes() {
        return sizeBytes;
    }

    public String getCourseId() {
        return courseId;
    }

    public LessonType getType() {
        return type;
    }

    public String getLessonName() {
        return lessonName;
    }

    public String getLessonDescription() {
        return lessonDescription;
    }

    public String getSectionId() {
        return sectionId;
    }

    public Integer getPosition() {
        return position;
    }

    public UploadStatus getStatus() {
        return status;
    }

    public String getMaterialId() {
        return materialId;
    }

    public String getLessonId() {
        return lessonId;
    }

    public String getTargetLessonId() {
        return targetLessonId;
    }

    public String getEtag() {
        return etag;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public LocalDateTime getConfirmedAt() {
        return confirmedAt;
    }
}
