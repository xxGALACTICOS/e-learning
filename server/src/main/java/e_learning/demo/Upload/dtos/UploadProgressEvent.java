package e_learning.demo.Upload.dtos;

public record UploadProgressEvent(
        String uploadId,
        String status,
        long elapsedMillis,
        String lessonId,
        String message) {
    public static UploadProgressEvent waiting(String uploadId) {
        return new UploadProgressEvent(uploadId, "PRESIGNED", 0, null,
                "Upload intent created. Waiting for the file transfer and storage confirmation.");
    }

    public static UploadProgressEvent completed(String uploadId, long elapsedMillis) {
        return completed(uploadId, elapsedMillis, null);
    }

    public static UploadProgressEvent completed(String uploadId, long elapsedMillis, String lessonId) {
        return new UploadProgressEvent(uploadId, "CONFIRMED", elapsedMillis, lessonId,
                "Upload confirmed and lesson material created.");
    }
}
