package e_learning.demo.auth.otp.provider;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
public class AuthevoOtpService {

    private final RestClient client;
    private final String apiKey;
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    public AuthevoOtpService(
        @Value("${authevo.base-url:https://api.authevo.dev}") String baseUrl,
        @Value("${authevo.api-key:}") String apiKey
    ) {
        this.client = RestClient.builder().baseUrl(baseUrl).build();
        this.apiKey = apiKey;
    }

    public int send(String phone, String language) {
        requireApiKey();

        Map<String, Object> request = Map.of(
            "phone", toInternationalPhone(phone),
            "language", language
        );

        try {
            Map<?, ?> response = client.post()
                .uri("/v1/otp/send")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .body(request)
                .retrieve()
                .body(Map.class);

            Object dataValue = response == null ? null : response.get("data");
            if (!(dataValue instanceof Map<?, ?> data)) {
                throw new IllegalStateException("Authevo returned an unexpected send response.");
            }

            Object expiresValue = data.get("expires_in");
            return expiresValue instanceof Number expires ? expires.intValue() : 300;
        } catch (RestClientResponseException exception) {
            throw providerException(exception);
        }
    }

    public boolean verify(String phone, String code) {
        requireApiKey();

        Map<String, Object> request = Map.of(
            "phone", toInternationalPhone(phone),
            "code", code
        );

        try {
            Map<?, ?> response = client.post()
                .uri("/v1/otp/verify")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .body(request)
                .retrieve()
                .body(Map.class);

            Object dataValue = response == null ? null : response.get("data");
            return dataValue instanceof Map<?, ?> data && Boolean.TRUE.equals(data.get("verified"));
        } catch (RestClientResponseException exception) {
            int status = exception.getStatusCode().value();
            if (status == 400 || status == 422) {
                return false;
            }
            if (status == 429) {
                throw new VerificationRateLimitException();
            }
            throw providerException(exception);
        }
    }

    private ProviderRequestException providerException(RestClientResponseException exception) {
        String errorCode = null;
        try {
            JsonNode root = objectMapper.readTree(exception.getResponseBodyAsString());
            JsonNode error = root == null ? null : root.path("error");
            if (error != null && !error.isMissingNode()) {
                JsonNode code = error.path("code");
                if (code.isString()) {
                    errorCode = code.stringValue();
                }
            }
        } catch (Exception ignored) {
            // Keep the HTTP status even when the provider response is not valid JSON.
        }
        return new ProviderRequestException(exception.getStatusCode().value(), errorCode);
    }

    private void requireApiKey() {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("AUTHEVO_API_KEY is not configured.");
        }
    }

    private String toInternationalPhone(String phone) {
        if (phone == null || !phone.matches("^01[0125]\\d{8}$")) {
            throw new IllegalArgumentException("A valid Egyptian mobile number is required.");
        }
        return "+20" + phone.substring(1);
    }

    public static class VerificationRateLimitException extends RuntimeException {
        public VerificationRateLimitException() {
            super("Too many verification attempts. Please wait before trying again.");
        }
    }

    public static class ProviderRequestException extends RuntimeException {
        private final int statusCode;
        private final String errorCode;

        public ProviderRequestException(int statusCode, String errorCode) {
            super("Authevo request failed with HTTP " + statusCode);
            this.statusCode = statusCode;
            this.errorCode = errorCode;
        }

        public int getStatusCode() {
            return statusCode;
        }

        public String getErrorCode() {
            return errorCode;
        }
    }
}
