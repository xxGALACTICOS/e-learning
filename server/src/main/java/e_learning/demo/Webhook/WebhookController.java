package e_learning.demo.Webhook;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import e_learning.demo.Webhook.dtos.WebhookResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/v1/webhooks")
@Tag(name = "Webhooks", description = "Public webhook endpoints called by infrastructure (e.g. S3).")
public class WebhookController {

    private final S3WebhookService s3WebhookService;

    public WebhookController(S3WebhookService s3WebhookService) {
        this.s3WebhookService = s3WebhookService;
    }

    @PostMapping("/s3")
    @Operation(summary = "S3 upload event webhook",
            description = "Public (no cookie auth). Called by S3/Lambda when an object is uploaded. Validates X-Webhook-Secret and confirms pending uploads to materialize lessons.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Webhook processed", content = @Content(schema = @Schema(implementation = WebhookResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid payload/signature", content = @Content),
            @ApiResponse(responseCode = "401", description = "Invalid webhook secret", content = @Content)
    })
    public ResponseEntity<WebhookResponse> receiveS3Event(
            @Parameter(description = "Shared webhook secret", required = false)
            @RequestHeader(value = "X-Webhook-Secret", required = false) String secret,
            @RequestBody String payload) {
        return ResponseEntity.ok(this.s3WebhookService.handle(secret, payload));
    }
}
