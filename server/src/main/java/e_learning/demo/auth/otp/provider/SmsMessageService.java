package e_learning.demo.auth.otp.provider;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Service
public class SmsMessageService {

    private static final Logger log = LoggerFactory.getLogger(SmsMessageService.class);

    private final RestClient client;
    private final String gatewayUrl;
    private final String apiKey;
    private final String fromNumber;

    public SmsMessageService(
            @Value("${sms.gateway.url:}") String gatewayUrl,
            @Value("${sms.gateway.api-key:}") String apiKey,
            @Value("${sms.from-number:01115871696}") String fromNumber) {
        this.client = RestClient.create();
        this.gatewayUrl = gatewayUrl;
        this.apiKey = apiKey;
        this.fromNumber = fromNumber;
    }

    public void sendOtp(String phone, String code) {
        String message = "Your e-learning verification code is: " + code + ". It expires in 5 minutes.";

        if (gatewayUrl == null || gatewayUrl.isBlank()) {
            // No gateway configured: log for local/dev use so OTP flow is still testable.
            log.warn("SMS_GATEWAY_URL is not configured. OTP for {} from {}: {}", phone, fromNumber, code);
            return;
        }

        Map<String, Object> payload = Map.of(
                "to", toInternationalPhone(phone),
                "from", fromNumber,
                "message", message);

        try {
            RestClient.RequestBodySpec request = client.post()
                    .uri(gatewayUrl)
                    .contentType(MediaType.APPLICATION_JSON);
            if (apiKey != null && !apiKey.isBlank()) {
                request = request.header("Authorization", "Bearer " + apiKey);
            }
            request.body(payload).retrieve().toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw new IllegalStateException(
                    "SMS gateway rejected the message (HTTP " + exception.getStatusCode().value() + ").");
        }
    }

    private String toInternationalPhone(String phone) {
        if (phone == null || !phone.matches("^01[0125]\\d{8}$")) {
            throw new IllegalArgumentException("A valid Egyptian mobile number is required.");
        }
        return "+20" + phone.substring(1);
    }

    public String getFromNumber() {
        return fromNumber;
    }
}
