package e_learning.demo.admin;

import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.annotation.Commit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Opt-in local test-data seeder for Postman.
 * Run with: .\mvnw.cmd -Dtest=AdminTestDataSeederTest -Dseed.admin=true test
 * Development only. Do not use these credentials in production.
 */
@SpringBootTest
class AdminTestDataSeederTest {

    private static final String ADMIN_PHONE = "01099990000";
    private static final String ADMIN_EMAIL = "admin.postman.test@elearning.local";
    private static final String ADMIN_PASSWORD = "Admin@12345-Test";

    @Autowired private UserAccountRepository userRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    @EnabledIfSystemProperty(named = "seed.admin", matches = "true")
    @Transactional
    @Commit
    void createAdminUserAndProfileForPostman() {
        UserAccount user = userRepository.findByPhoneAndDeletedAtIsNull(ADMIN_PHONE)
                .orElse(null);

        if (user == null) {
            if (userRepository.existsByPhone(ADMIN_PHONE)) {
                throw new IllegalStateException("The test phone belongs to a deleted account.");
            }

            user = new UserAccount();
            user.setFirstName("Postman");
            user.setLastName("Admin");
            user.setPhone(ADMIN_PHONE);
            user.setEmail(ADMIN_EMAIL);
            user.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));
            user.setRole(Role.ADMIN);
            user = userRepository.saveAndFlush(user);
        } else {
            if (user.getRole() != Role.ADMIN) {
                throw new IllegalStateException("The test phone is already used by a non-admin.");
            }
            if (!passwordEncoder.matches(ADMIN_PASSWORD, user.getPassword())) {
                user.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));
                userRepository.saveAndFlush(user);
            }
        }

        if (adminRepository.findByUserAccount_Id(user.getId()).isEmpty()) {
            Admin admin = new Admin();
            admin.setUserAccount(user);
            adminRepository.saveAndFlush(admin);
        }

        UserAccount saved = userRepository.findByPhoneAndDeletedAtIsNull(ADMIN_PHONE)
                .orElseThrow();
        assertEquals(Role.ADMIN, saved.getRole());
        assertTrue(passwordEncoder.matches(ADMIN_PASSWORD, saved.getPassword()));
        assertTrue(adminRepository.findByUserAccount_Id(saved.getId()).isPresent());
    }
}
