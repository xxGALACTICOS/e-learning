package e_learning.demo.Webhook;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Webhook.dtos.WebhookResponse;

@RestController
@RequestMapping("/api/v1/webhooks")
public class WebhookController {

    private final S3WebhookService s3WebhookService;

    public WebhookController(S3WebhookService s3WebhookService) {
        this.s3WebhookService = s3WebhookService;
    }

    @PostMapping("/s3")
    public ResponseEntity<WebhookResponse> receiveS3Event(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String secret,
            @RequestBody String payload) {
        return ResponseEntity.ok(this.s3WebhookService.handle(secret, payload));
    }
}
