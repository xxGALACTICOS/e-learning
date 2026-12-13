package e_learning.demo.auth.otp.provider;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Service
public class WhatsAppMessageService {

    private final RestClient client = RestClient.create();

    private final String phoneNumberId;
    private final String accessToken;
    private final String apiVersion;
    private final String templateName;
    private final String language;

    public WhatsAppMessageService(
        @Value("${whatsapp.phone-number-id:}") String phoneNumberId,
        @Value("${whatsapp.access-token:}") String accessToken,
        @Value("${whatsapp.api-version:v27.0}") String apiVersion,
        @Value("${whatsapp.otp-template-name:}") String templateName,
        @Value("${whatsapp.otp-template-language:en_US}") String language
    ) {
        this.phoneNumberId = phoneNumberId;
        this.accessToken = accessToken;
        this.apiVersion = apiVersion;
        this.templateName = templateName;
        this.language = language;
    }

    public void sendAuthenticationCode(String phone, String code) {
        if (
            phoneNumberId.isBlank()
                || accessToken.isBlank()
                || templateName.isBlank()
        ) {
            throw new IllegalStateException(
                "WhatsApp Cloud API is not configured. Set the credentials and approved authentication template."
            );
        }

        Map<String, Object> bodyParameters = Map.of(
            "type", "body",
            "parameters", List.of(Map.of("type", "text", "text", code))
        );

        Map<String, Object> buttonParameters = Map.of(
            "type", "button",
            "sub_type", "url",
            "index", "0",
            "parameters", List.of(Map.of("type", "text", "text", code))
        );

        Map<String, Object> template = Map.of(
            "name", templateName,
            "language", Map.of("code", language),
            "components", List.of(bodyParameters, buttonParameters)
        );

        Map<String, Object> payload = Map.of(
            "messaging_product", "whatsapp",
            "recipient_type", "individual",
            "to", "2" + phone,
            "type", "template",
            "template", template
        );

        try {
            client.post()
                .uri(
                    "https://graph.facebook.com/"
                        + apiVersion
                        + "/"
                        + phoneNumberId
                        + "/messages"
                )
                .contentType(MediaType.APPLICATION_JSON)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .body(payload)
                .retrieve()
                .toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw new IllegalStateException(
                "WhatsApp rejected the message (HTTP "
                    + exception.getStatusCode().value()
                    + "). Check the approved authentication template."
            );
        }
    }
}
