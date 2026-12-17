package e_learning.demo.Course;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import com.fasterxml.jackson.annotation.JsonIgnore;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.teacher.Teacher;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "courses",
        uniqueConstraints = @UniqueConstraint(name = "uk_course_name_grade", columnNames = { "name", "grade" }),
        indexes = {
                @Index(name = "idx_courses_teacher_id", columnList = "teacher_id"),
                @Index(name = "idx_courses_status", columnList = "status")
        }
)
public class Course {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String description;

    @Column(name = "subject")
    private String subject;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GradeEnum grade;

    @Column(nullable = false)
    private Integer price;

    @Column(name = "cover_image")
    private String coverImage;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20)
    private CourseStatus status = CourseStatus.DRAFT;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id")
    private Teacher teacher;

    @Column(name = "teacher_id", insertable = false, updatable = false)
    private Long teacherId;

    @JsonIgnore
    @OneToMany(mappedBy = "course")
    private Set<Lesson> lessons = new HashSet<>();

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public Course() {
    }

    public Course(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public Course(String name, String description, GradeEnum grade, Integer price, String coverImage) {
        this(name, description, grade, price, coverImage, null);
    }

    public Course(String name, String description, GradeEnum grade, Integer price, String coverImage, String subject) {
        this.name = name;
        this.description = description;
        this.grade = grade;
        this.price = price;
        this.coverImage = coverImage;
        this.subject = subject;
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

    public String getSubject() { return subject; }

    public void setSubject(String subject) { this.subject = subject; }

    public void setDescription(String description) {
        this.description = description;
    }

    public GradeEnum getGrade() {
        return grade;
    }

    public void setGrade(GradeEnum grade) {
        this.grade = grade;
    }

    public Integer getPrice() {
        return price;
    }

    public void setPrice(Integer price) {
        this.price = price;
    }

    public String getCoverImage() {
        return coverImage;
    }

    public void setCoverImage(String coverImage) {
        this.coverImage = coverImage;
    }

    public CourseStatus getStatus() {
        return status == null ? CourseStatus.DRAFT : status;
    }

    public void setStatus(CourseStatus status) {
        this.status = status == null ? CourseStatus.DRAFT : status;
    }

    public Teacher getTeacher() {
        return teacher;
    }

    public void setTeacher(Teacher teacher) {
        this.teacher = teacher;
        this.teacherId = teacher == null ? null : teacher.getId();
    }

    public Long getTeacherId() {
        return teacherId != null ? teacherId : (teacher == null ? null : teacher.getId());
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
