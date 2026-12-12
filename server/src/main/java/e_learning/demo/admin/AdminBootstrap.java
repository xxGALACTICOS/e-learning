package e_learning.demo.admin;

import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Configuration
@RequiredArgsConstructor
public class AdminBootstrap {

    private final AdminRepository adminRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap-admin.first-name:}")
    private String firstName;

    @Value("${app.bootstrap-admin.last-name:}")
    private String lastName;

    @Value("${app.bootstrap-admin.phone:}")
    private String phone;

    @Value("${app.bootstrap-admin.email:}")
    private String email;

    @Value("${app.bootstrap-admin.password:}")
    private String password;

    @Bean
    ApplicationRunner createInitialAdmin() {
        return args -> createAdminIfConfigured();
    }

    @Transactional
    protected void createAdminIfConfigured() {
        if (password == null || password.isBlank()) {
            return; // No public admin registration; bootstrap only with a secret environment value.
        }
        if (phone == null || phone.isBlank() || firstName == null || firstName.isBlank()
                || lastName == null || lastName.isBlank()) {
            throw new IllegalStateException(
                    "Initial admin requires APP_BOOTSTRAP_ADMIN_PHONE, FIRST_NAME and LAST_NAME.");
        }

        if (userRepository.existsByPhone(phone)) {
            UserAccount existing = userRepository.findByPhoneAndDeletedAtIsNull(phone)
                    .orElseThrow(() -> new IllegalStateException(
                            "The configured initial admin phone belongs to a deleted account."));
            if (existing.getRole() != Role.ADMIN
                    || adminRepository.findByUserAccount_Id(existing.getId()).isEmpty()) {
                throw new IllegalStateException(
                        "The configured initial admin phone is already used by a non-admin account.");
            }
            return;
        }

        UserAccount user = new UserAccount();
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setPhone(phone);
        user.setEmail(email == null || email.isBlank() ? null : email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(Role.ADMIN);

        Admin admin = new Admin();
        admin.setUserAccount(user);
        adminRepository.save(admin);
    }
}