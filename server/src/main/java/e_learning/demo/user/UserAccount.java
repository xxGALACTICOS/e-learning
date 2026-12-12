package e_learning.demo.user;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
@Entity @Table(name="users")
@Getter @Setter @NoArgsConstructor
public class UserAccount {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(unique=true) private String username;
 @Column(nullable=false) private String firstName;
 @Column(nullable=false) private String lastName;
 @Column(nullable=false) private String password;
 @Column(unique=true) private String email;
 @Column(unique=true) private String phone;
 private String address;
 @Enumerated(EnumType.STRING) @Column(nullable=false) private Role role;
 @CreationTimestamp @Column(nullable=false,updatable=false) private LocalDateTime createdAt;
 @UpdateTimestamp @Column(nullable=false) private LocalDateTime updatedAt;
 private LocalDateTime deletedAt;
}