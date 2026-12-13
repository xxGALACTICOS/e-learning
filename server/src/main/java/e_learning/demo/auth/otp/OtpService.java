package e_learning.demo.auth.otp;

import e_learning.demo.auth.otp.dto.OtpPurpose;
import e_learning.demo.auth.otp.dto.OtpResponse;
import e_learning.demo.auth.otp.provider.AuthevoOtpService;
import e_learning.demo.user.UserAccountRepository;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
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
    private final AuthevoOtpService authevo;

    @Value("${otp.code-ttl-seconds:600}")
    private int otpTtlSeconds = 600;

    @Value("${otp.resend-cooldown-seconds:60}")
    private int resendCooldownSeconds = 60;

    @Value("${otp.max-attempts:5}")
    private int maxAttempts = 5;

    @Value("${otp.max-per-hour:5}")
    private int maxPerHour = 5;

    @Value("${authevo.language:en}")
    private String language = "en";

    public OtpService(
        StringRedisTemplate redis,
        UserAccountRepository users,
        AuthevoOtpService authevo
    ) {
        this.redis = redis;
        this.users = users;
        this.authevo = authevo;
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

        try {
            int providerExpiry = authevo.send(phone, language);
            int effectiveExpiry = providerExpiry > 0 ? providerExpiry : otpTtlSeconds;

            redis.delete(pendingKey);
            redis.opsForHash().put(pendingKey, "attempts", "0");
            redis.expire(pendingKey, Duration.ofSeconds(effectiveExpiry));

            return new OtpResponse(
                "Verification code sent successfully.",
                effectiveExpiry,
                resendCooldownSeconds
            );
        } catch (AuthevoOtpService.ProviderRequestException exception) {
            redis.delete(cooldownKey);
            String code = exception.getErrorCode();
            log.warn("WhatsApp OTP provider rejected send request: HTTP {}, code={}",
                exception.getStatusCode(), code == null ? "unavailable" : code);

            if ("CHANNEL_NOT_LINKED".equals(code)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "WhatsApp delivery is not available for this number right now. Please try again later."
                );
            }
            if (exception.getStatusCode() == 401) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The OTP service configuration is invalid. Please contact support."
                );
            }
            if (exception.getStatusCode() == 429) {
                throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "The OTP service is temporarily rate-limited. Please try again later."
                );
            }
            if (exception.getStatusCode() == 400 || exception.getStatusCode() == 422) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The WhatsApp OTP service rejected the phone number or request. Check the number and try again."
                );
            }
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Could not send the verification code through WhatsApp. Please try again later."
            );
        } catch (RuntimeException exception) {
            redis.delete(cooldownKey);
            log.error("WhatsApp OTP send failed before a successful provider response: {}",
                exception.getClass().getSimpleName());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Could not send the verification code through WhatsApp. Please try again later."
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
        if (!Boolean.TRUE.equals(redis.hasKey(pendingKey))) {
            throw badRequest("The code is incorrect or has expired.");
        }

        final boolean verified;
        try {
            verified = authevo.verify(phone, code);
        } catch (AuthevoOtpService.VerificationRateLimitException exception) {
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many verification attempts. Please wait before trying again."
            );
        } catch (RuntimeException exception) {
            log.error("WhatsApp OTP verification failed: {}", exception.getClass().getSimpleName());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "The verification service is temporarily unavailable. Please try again."
            );
        }

        if (!verified) {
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
