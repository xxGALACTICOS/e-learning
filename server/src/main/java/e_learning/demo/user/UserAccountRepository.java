package e_learning.demo.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByPhoneAndDeletedAtIsNull(String phone);

    Optional<UserAccount> findByIdAndDeletedAtIsNull(Long id);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndDeletedAtIsNull(String phone);
}
