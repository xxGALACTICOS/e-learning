package e_learning.demo.auth.otp;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import e_learning.demo.auth.otp.dto.OtpPurpose;
import e_learning.demo.auth.otp.provider.SmsMessageService;
import e_learning.demo.user.UserAccountRepository;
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

        String ticket = service.verify(PHONE_SUCCESS, "SIGNUP", "123456");
        service.consumeVerificationTicket(ticket, PHONE_SUCCESS, OtpPurpose.SIGNUP);

        assertThrows(
            ResponseStatusException.class,
            () -> service.consumeVerificationTicket(ticket, PHONE_SUCCESS, OtpPurpose.SIGNUP)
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

    private OtpService createService() {
        UserAccountRepository users = mock(UserAccountRepository.class);
        when(users.existsByPhone(PHONE_SUCCESS)).thenReturn(false);
        when(users.existsByPhone(PHONE_ATTEMPTS)).thenReturn(false);
        when(users.existsByPhoneAndDeletedAtIsNull(PHONE_SUCCESS)).thenReturn(false);
        when(users.existsByPhoneAndDeletedAtIsNull(PHONE_ATTEMPTS)).thenReturn(false);

        SmsMessageService smsMessageService = mock(SmsMessageService.class);
        OtpCodeGenerator codeGenerator = mock(OtpCodeGenerator.class);
        when(codeGenerator.generate()).thenReturn("123456");

        return new OtpService(
            redis,
            users,
            smsMessageService,
            codeGenerator,
            "test-otp-secret-that-is-long-enough"
        );
    }
}
