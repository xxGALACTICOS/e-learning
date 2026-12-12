package e_learning.demo.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount,Long> {
    Optional<UserAccount> findByPhoneAndDeletedAtIsNull(String phone);
    Optional<UserAccount> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);
    Optional<UserAccount> findByIdAndDeletedAtIsNull(Long id);
    boolean existsByPhone(String phone);
    boolean existsByEmailIgnoreCase(String email);
}
