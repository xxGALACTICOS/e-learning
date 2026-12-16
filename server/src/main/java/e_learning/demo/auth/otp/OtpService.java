package e_learning.demo.auth.otp;

import e_learning.demo.auth.otp.dto.OtpPurpose;
import e_learning.demo.auth.otp.dto.OtpResponse;
import e_learning.demo.auth.otp.provider.SmsMessageService;
import e_learning.demo.user.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);

    private static final DefaultRedisScript<Long> VERIFY_ATTEMPT_SCRIPT = new DefaultRedisScript<>(
        "local exists = redis.call('EXISTS', KEYS[1]); "
            + "if exists == 0 then return -1 end; "
            + "local attempts = redis.call('HINCRBY', KEYS[1], 'attempts', 1); "
            + "if attempts >= tonumber(ARGV[1]) then redis.call('DEL', KEYS[1]); return -2 end; "
            + "return attempts",
        Long.class
    );

    private static final DefaultRedisScript<Long> CONSUME_TICKET_SCRIPT = new DefaultRedisScript<>(
        "local value = redis.call('GET', KEYS[1]); "
            + "if value == ARGV[1] then redis.call('DEL', KEYS[1]); return 1 end; "
            + "return 0",
        Long.class
    );

    private final StringRedisTemplate redis;
    private final UserAccountRepository users;
    private final SmsMessageService smsMessageService;
    private final OtpCodeGenerator codeGenerator;
    private final String otpSecret;

    @Value("${otp.code-ttl-seconds:600}")
    private int otpTtlSeconds = 600;

    @Value("${otp.resend-cooldown-seconds:60}")
    private int resendCooldownSeconds = 60;

    @Value("${otp.max-attempts:5}")
    private int maxAttempts = 5;

    @Value("${otp.max-per-hour:5}")
    private int maxPerHour = 5;

    public OtpService(
        StringRedisTemplate redis,
        UserAccountRepository users,
        SmsMessageService smsMessageService,
        OtpCodeGenerator codeGenerator,
        @Value("${jwt.secret:}") String otpSecret
    ) {
        this.redis = redis;
        this.users = users;
        this.smsMessageService = smsMessageService;
        this.codeGenerator = codeGenerator;
        this.otpSecret = otpSecret;
    }

    public OtpResponse send(String phone, OtpPurpose purpose) {
        if (purpose == null) {
            throw badRequest("OTP purpose is required.");
        }

        boolean accountExists = users.existsByPhone(phone);
        boolean activeAccountExists = users.existsByPhoneAndDeletedAtIsNull(phone);

        if (purpose == OtpPurpose.SIGNUP && accountExists) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This phone number is already registered."
            );
        }

        if (purpose == OtpPurpose.PASSWORD_RESET && !activeAccountExists) {
            return new OtpResponse(
                "If the account exists, a verification code has been sent.",
                otpTtlSeconds,
                resendCooldownSeconds
            );
        }

        String pendingKey = pendingKey(phone, purpose);
        String cooldownKey = cooldownKey(phone, purpose);
        String rateKey = rateKey(phone, purpose);

        Boolean cooldownCreated = redis.opsForValue().setIfAbsent(
            cooldownKey, "1", Duration.ofSeconds(resendCooldownSeconds)
        );

        if (!Boolean.TRUE.equals(cooldownCreated)) {
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Please wait before requesting another code."
            );
        }

        Long count = redis.opsForValue().increment(rateKey);
        if (count != null && count == 1) {
            redis.expire(rateKey, Duration.ofHours(1));
        }

        if (count != null && count > maxPerHour) {
            redis.opsForValue().decrement(rateKey);
            redis.delete(cooldownKey);
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many code requests. Try again later."
            );
        }

        String code = codeGenerator.generate();
        String digest = hash(code, phone, purpose);

        try {
            smsMessageService.sendOtp(phone, code);

            redis.delete(pendingKey);
            redis.opsForHash().put(pendingKey, "digest", digest);
            redis.opsForHash().put(pendingKey, "attempts", "0");
            redis.expire(pendingKey, Duration.ofSeconds(otpTtlSeconds));

            return new OtpResponse(
                "Verification code sent successfully.",
                otpTtlSeconds,
                resendCooldownSeconds
            );
        } catch (RuntimeException exception) {
            redis.delete(cooldownKey);
            log.error("SMS OTP send failed: {}", exception.getClass().getSimpleName());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Could not send the verification code by SMS. Please try again later."
            );
        }
    }

    public String verify(String phone, String rawPurpose, String code) {
        if (code == null || !code.matches("^[0-9]{6}$")) {
            throw badRequest("The verification code must contain exactly 6 digits.");
        }

        OtpPurpose purpose;
        try {
            purpose = OtpPurpose.valueOf(rawPurpose.toUpperCase(Locale.ROOT));
        } catch (RuntimeException exception) {
            throw badRequest("Invalid OTP purpose.");
        }

        String pendingKey = pendingKey(phone, purpose);
        Object storedDigest = redis.opsForHash().get(pendingKey, "digest");
        if (!(storedDigest instanceof String expectedDigest)) {
            throw badRequest("The code is incorrect or has expired.");
        }

        String actualDigest = hash(code, phone, purpose);
        if (!MessageDigest.isEqual(expectedDigest.getBytes(StandardCharsets.UTF_8), actualDigest.getBytes(StandardCharsets.UTF_8))) {
            Long attempts = redis.execute(
                VERIFY_ATTEMPT_SCRIPT,
                List.of(pendingKey),
                String.valueOf(maxAttempts)
            );

            if (attempts == null || attempts < 0) {
                throw badRequest("The code is incorrect or has expired.");
            }
            throw badRequest("The code is incorrect or has expired.");
        }

        redis.delete(pendingKey);
        redis.delete(cooldownKey(phone, purpose));

        String ticket = UUID.randomUUID().toString() + UUID.randomUUID().toString();
        redis.opsForValue().set(
            ticketKey(ticket),
            phone + "|" + purpose.name(),
            Duration.ofMinutes(5)
        );
        return ticket;
    }

    public void consumeVerificationTicket(String ticket, String phone, OtpPurpose purpose) {
        if (ticket == null || ticket.isBlank()) {
            throw badRequest("Phone verification is required.");
        }

        Long consumed = redis.execute(
            CONSUME_TICKET_SCRIPT,
            List.of(ticketKey(ticket)),
            phone + "|" + purpose.name()
        );

        if (consumed == null || consumed != 1L) {
            throw badRequest(
                "The verification session is invalid or has expired. Verify your phone again."
            );
        }
    }

    private String hash(String code, String phone, OtpPurpose purpose) {
        if (otpSecret == null || otpSecret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET must be configured for OTP hashing.");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(otpSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] bytes = mac.doFinal((purpose.name() + ":" + phone + ":" + code).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(bytes.length * 2);
            for (byte b : bytes) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to hash OTP", e);
        }
    }

    private String pendingKey(String phone, OtpPurpose purpose) {
        return "otp:pending:" + purpose + ":" + phone;
    }

    private String cooldownKey(String phone, OtpPurpose purpose) {
        return "otp:cooldown:" + purpose + ":" + phone;
    }

    private String rateKey(String phone, OtpPurpose purpose) {
        return "otp:rate:" + purpose + ":" + phone;
    }

    private String ticketKey(String ticket) {
        return "otp:ticket:" + ticket;
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
