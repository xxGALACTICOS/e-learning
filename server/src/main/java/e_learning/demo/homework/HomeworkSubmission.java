package e_learning.demo.homework;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.student.Student;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "homework_submissions",
        uniqueConstraints = @UniqueConstraint(name = "uk_homework_submission_student_lesson",
                columnNames = {"student_id", "lesson_id"}))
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

    @Column(columnDefinition = "text")
    private String content;

    @Column(name = "file_url", length = 2048)
    private String fileUrl;

    @Column(name = "object_key", length = 1024)
    private String objectKey;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "content_type", length = 255)
    private String contentType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private HomeworkSubmissionStatus status = HomeworkSubmissionStatus.PENDING;

    private Integer score;

    @Column(name = "max_score")
    private Integer maxScore = 20;

    @Column(columnDefinition = "text")
    private String feedback;

    @CreationTimestamp
    @Column(name = "submitted_at", nullable = false, updatable = false)
    private LocalDateTime submittedAt;

    @Column(name = "graded_at")
    private LocalDateTime gradedAt;
}
