package e_learning.demo.accesscode;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;

public interface AccessCodeRepository extends JpaRepository<AccessCode, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AccessCode> findByCode(String code);

    boolean existsByCode(String code);
}