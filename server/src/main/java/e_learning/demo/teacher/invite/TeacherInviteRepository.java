package e_learning.demo.teacher.invite;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.Optional;

public interface TeacherInviteRepository extends JpaRepository<TeacherInvite, String> {
    Optional<TeacherInvite> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select invite from TeacherInvite invite where invite.tokenHash = :tokenHash")
    Optional<TeacherInvite> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);
}
