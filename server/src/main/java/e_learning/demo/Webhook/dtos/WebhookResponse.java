package e_learning.demo.Webhook.dtos;

public record WebhookResponse(
        boolean received,
        String eventId,
        boolean duplicate,
        String status,
        String lessonId,
        String materialId) {

    public static WebhookResponse duplicate(String eventId) {
        return new WebhookResponse(true, eventId, true, "DUPLICATE_EVENT", null, null);
    }

    public static WebhookResponse ignored(String eventId) {
        return new WebhookResponse(true, eventId, false, "IGNORED", null, null);
    }

    public static WebhookResponse confirmed(String eventId, boolean duplicatePending, String lessonId, String materialId) {
        return new WebhookResponse(true, eventId, false, duplicatePending ? "ALREADY_CONFIRMED" : "CONFIRMED", lessonId, materialId);
    }
}
