package e_learning.demo.homeworksubmission;

import e_learning.demo.Course.Course;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.student.Student;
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
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(
        name = "homework_submissions",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_homework_submission_student_lesson",
                columnNames = {"student_id", "lesson_id"}),
        indexes = {
                @Index(name = "idx_hw_sub_course_id", columnList = "course_id"),
                @Index(name = "idx_hw_sub_lesson_id", columnList = "lesson_id"),
                @Index(name = "idx_hw_sub_student_id", columnList = "student_id"),
                @Index(name = "idx_hw_sub_status", columnList = "status")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class HomeworkSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id", nullable = false)
    private Lesson lesson;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(nullable = false, length = 255)
    private String fileName;

    @Column(nullable = false, length = 120)
    private String contentType;

    @Column(nullable = false)
    private Long sizeBytes;

    @Column(nullable = false, length = 512)
    private String storageKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private HomeworkSubmissionStatus status = HomeworkSubmissionStatus.SUBMITTED;

    private Integer score;

    @Column(nullable = false)
    private Integer maxScore = 20;

    @Column(length = 2000)
    private String feedback;

    private Long gradedByUserId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime submittedAt;

    private LocalDateTime gradedAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
