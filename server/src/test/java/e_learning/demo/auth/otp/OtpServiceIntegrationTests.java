package e_learning.demo.auth.otp;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.anyString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import e_learning.demo.auth.otp.dto.OtpPurpose;
import e_learning.demo.auth.otp.provider.SmsMessageService;
import e_learning.demo.user.UserAccountRepository;
import e_learning.demo.teacher.invite.TeacherInviteRepository;
import e_learning.demo.teacher.invite.TeacherInvite;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
class OtpServiceIntegrationTests {

    private static final String PHONE_SUCCESS = "01000000001";
    private static final String PHONE_ATTEMPTS = "01000000002";

    @Autowired
    private StringRedisTemplate redis;

    @AfterEach
    void cleanRedisKeys() {
        for (String phone : new String[] { PHONE_SUCCESS, PHONE_ATTEMPTS }) {
            redis.delete("otp:pending:SIGNUP:" + phone);
            redis.delete("otp:cooldown:SIGNUP:" + phone);
            redis.delete("otp:rate:SIGNUP:" + phone);
        }
    }

    @Test
    void verificationAndTicketAreBothSingleUse() {
        OtpService service = createService();
        service.send(PHONE_SUCCESS, OtpPurpose.SIGNUP);
        assertEquals("STUDENT", redis.opsForHash().get("otp:pending:SIGNUP:" + PHONE_SUCCESS, "registrationType"));

        String ticket = service.verify(PHONE_SUCCESS, "SIGNUP", "123456");
        assertEquals(PHONE_SUCCESS + "|SIGNUP|STUDENT", redis.opsForValue().get("otp:ticket:" + ticket));
        service.consumeSignupVerificationTicket(ticket, PHONE_SUCCESS, null);

        assertThrows(
            ResponseStatusException.class,
            () -> service.consumeSignupVerificationTicket(ticket, PHONE_SUCCESS, null)
        );
        assertThrows(
            ResponseStatusException.class,
            () -> service.verify(PHONE_SUCCESS, "SIGNUP", "123456")
        );
    }

    @Test
    void fiveWrongCodesInvalidateTheOtp() {
        OtpService service = createService();
        service.send(PHONE_ATTEMPTS, OtpPurpose.SIGNUP);

        for (int attempt = 0; attempt < 5; attempt++) {
            assertThrows(
                ResponseStatusException.class,
                () -> service.verify(PHONE_ATTEMPTS, "SIGNUP", "000000")
            );
        }

        assertThrows(
            ResponseStatusException.class,
            () -> service.verify(PHONE_ATTEMPTS, "SIGNUP", "123456")
        );
    }


    @Test
    void teacherOtpTicketIsBoundToTheInvitationAndPhone() {
        TeacherInviteRepository invites = mock(TeacherInviteRepository.class);
        TeacherInvite invite = new TeacherInvite();
        invite.setTokenHash(sha256("teacher-invite-token"));
        invite.setPhone(PHONE_SUCCESS);
        invite.setExpiresAt(LocalDateTime.now().plusHours(2));
        when(invites.findByTokenHash(anyString())).thenReturn(Optional.of(invite));
        OtpService service = createService(invites);

        service.send(PHONE_SUCCESS, OtpPurpose.SIGNUP, "teacher-invite-token");
        assertEquals("TEACHER", redis.opsForHash().get("otp:pending:SIGNUP:" + PHONE_SUCCESS, "registrationType"));
        String ticket = service.verify(PHONE_SUCCESS, "SIGNUP", "123456", "teacher-invite-token");
        String storedContext = redis.opsForValue().get("otp:ticket:" + ticket);
        assertTrue(storedContext.startsWith(PHONE_SUCCESS + "|SIGNUP|TEACHER|"));

        service.consumeSignupVerificationTicket(ticket, PHONE_SUCCESS, "teacher-invite-token");
        assertThrows(ResponseStatusException.class,
            () -> service.consumeSignupVerificationTicket(ticket, PHONE_SUCCESS, "teacher-invite-token"));
    }

    private static String sha256(String value) {
        try {
            byte[] digest = java.security.MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new RuntimeException(exception);
        }
    }

    private OtpService createService() {
        return createService(mock(TeacherInviteRepository.class));
    }

    private OtpService createService(TeacherInviteRepository invites) {
        UserAccountRepository users = mock(UserAccountRepository.class);
        when(users.existsByPhone(PHONE_SUCCESS)).thenReturn(false);
        when(users.existsByPhone(PHONE_ATTEMPTS)).thenReturn(false);
        when(users.existsByPhoneAndDeletedAtIsNull(PHONE_SUCCESS)).thenReturn(false);
        when(users.existsByPhoneAndDeletedAtIsNull(PHONE_ATTEMPTS)).thenReturn(false);

        SmsMessageService sms = mock(SmsMessageService.class);
        OtpCodeGenerator codeGenerator = mock(OtpCodeGenerator.class);
        when(codeGenerator.generate()).thenReturn("123456");

        return new OtpService(redis, users, sms, invites, codeGenerator, "test-otp-secret");
    }
}
