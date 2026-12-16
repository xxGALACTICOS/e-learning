package e_learning.demo.Lesson;

import e_learning.demo.Course.*;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import jakarta.persistence.EnumType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "lessons", uniqueConstraints = @UniqueConstraint(name = "uk_lesson_course_name_position", columnNames = {
        "course_id", "name", "position" }))
public class Lesson {
        @Id
        @GeneratedValue(strategy = GenerationType.UUID)
        private String id;

        @Column(nullable = false)
        private String name;

        @Column(nullable = false)
        private String description;

        @Enumerated(EnumType.STRING)
        @Column(nullable = false)
        private LessonType type;

        @Column(nullable = false)
        private String sectionName;

        @Column(nullable = false)
        private Integer position;

        @Column(name = "material_id")
        private String materialId;

        @Column(name = "external_url", length = 2048)
        private String externalUrl;

        @Column(columnDefinition = "text")
        private String content;

        @Column(nullable = false, columnDefinition = "boolean default true")
        private boolean published = true;

        @ManyToOne(fetch = FetchType.LAZY, optional = false)
        @JoinColumn(name = "course_id", nullable = false)
        private Course course;

        @Column(name = "course_id", nullable = false, insertable = false, updatable = false)
        private String courseId;

        @CreationTimestamp
        private LocalDateTime createdAt;

        @UpdateTimestamp
        private LocalDateTime updatedAt;

        protected Lesson() {
        }

        public Lesson(String name, String description) {
                this.name = name;
                this.description = description;
        }

        public Lesson(String name, String description, LessonType type, String section, Integer position,
                        String materialId,
                        Course course) {
                this.name = name;
                this.description = description;
                this.type = type;
                this.sectionName = section;
                this.position = position;
                this.materialId = materialId;
                this.course = course;
        }

        public Lesson(String id, String name, String description, LessonType type, String section, Integer position,
                        String materialId, Course course) {
                this(name, description, type, section, position, materialId, course);
                this.id = id;
        }

        public String getId() {
                return id;
        }

        public void setId(String id) {
                this.id = id;
        }

        public String getName() {
                return name;
        }

        public void setName(String name) {
                this.name = name;
        }

        public String getDescription() {
                return description;
        }

        public void setDescription(String description) {
                this.description = description;
        }

        public LessonType getType() {
                return type;
        }

        public void setType(LessonType type) {
                this.type = type;
        }

        public String getSectionName() {
                return sectionName;
        }

        public void setSectionName(String sectionName) {
                this.sectionName = sectionName;
        }

        public Integer getPosition() {
                return position;
        }

        public void setPosition(Integer position) {
                this.position = position;
        }

        public String getMaterialId() {
                return materialId;
        }

        public void setMaterialId(String materialId) {
                this.materialId = materialId;
        }

        public String getExternalUrl() {
                return externalUrl;
        }

        public void setExternalUrl(String externalUrl) {
                this.externalUrl = externalUrl;
        }

        public String getContent() {
                return content;
        }

        public void setContent(String content) {
                this.content = content;
        }

        public boolean isPublished() {
                return published;
        }

        public void setPublished(boolean published) {
                this.published = published;
        }

        public Course getCourse() {
                return course;
        }

        public void setCourse(Course course) {
                this.course = course;
        }

        public String getCourseId() {
                return courseId;
        }

        public LocalDateTime getCreatedAt() {
                return createdAt;
        }

        public LocalDateTime getUpdatedAt() {
                return updatedAt;
        }

        public void setCourseId(String courseId) {
                this.courseId = courseId;
        }
}