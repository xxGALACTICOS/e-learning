package e_learning.demo.student;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.user.UserAccount;
import jakarta.persistence.*;
import lombok.*;
@Entity
@Table(name = "students")
@Getter @Setter @NoArgsConstructor
public class Student {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(optional = false, cascade = CascadeType.PERSIST)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private UserAccount userAccount;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, name = "academic_year")
    private GradeEnum year;
}   