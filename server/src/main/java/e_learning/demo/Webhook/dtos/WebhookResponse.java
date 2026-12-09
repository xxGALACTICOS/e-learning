package e_learning.demo.Webhook.dtos;

public record WebhookResponse(
        boolean received,
        String eventId,
        boolean duplicate) {
}
