package e_learning.demo.teacher.invite;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TeacherInviteRepository extends JpaRepository<TeacherInvite, String> {
    Optional<TeacherInvite> findByTokenHash(String tokenHash);
}
