package e_learning.demo.teacher;

import e_learning.demo.admin.Admin;
import e_learning.demo.constants.SubjectEnum;
import e_learning.demo.user.UserAccount;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "teachers")
@Getter
@Setter
@NoArgsConstructor
public class Teacher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, cascade = CascadeType.PERSIST)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private UserAccount userAccount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TeacherStatus status = TeacherStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "subject", length = 30)
    private SubjectEnum subject;

    @Column(length = 120)
    private String specialization;

    @Column(length = 1000)
    private String bio;

    @Column(name = "profile_image", length = 2048)
    private String profileImage;

    private LocalDateTime reviewedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_admin_id")
    private Admin reviewedBy;
}