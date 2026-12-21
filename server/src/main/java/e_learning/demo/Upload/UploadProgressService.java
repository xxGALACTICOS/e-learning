package e_learning.demo.Upload;

import java.io.IOException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import e_learning.demo.Upload.dtos.UploadProgressEvent;

@Service
@EnableScheduling
public class UploadProgressService {
    private static final long SSE_TIMEOUT_MS = 10 * 60 * 1000L;
    private final PendingUploadRepository repository;
    private final Map<String, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public UploadProgressService(PendingUploadRepository repository) {
        this.repository = repository;
    }

    public SseEmitter subscribe(String uploadId) {
        PendingUpload upload = repository.findById(uploadId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Upload was not found"));
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitters.computeIfAbsent(uploadId, ignored -> new CopyOnWriteArrayList<>()).add(emitter);
        Runnable cleanup = () -> remove(uploadId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(() -> {
            cleanup.run();
            emitter.complete();
        });
        emitter.onError(ignored -> cleanup.run());

        // Register before checking persistence so a webhook racing this request cannot be lost.
        if (upload.isConfirmed()) {
            send(emitter, UploadProgressEvent.completed(upload.getId(), elapsedMillis(upload)));
            emitter.complete();
            cleanup.run();
        } else {
            send(emitter, UploadProgressEvent.waiting(uploadId));
        }
        return emitter;
    }

    public void publishCompleted(String uploadId, long elapsedMillis, String lessonId) {
        CopyOnWriteArrayList<SseEmitter> subscribers = emitters.remove(uploadId);
        if (subscribers == null) return;
        UploadProgressEvent event = UploadProgressEvent.completed(uploadId, elapsedMillis, lessonId);
        for (SseEmitter emitter : subscribers) {
            send(emitter, event);
            emitter.complete();
        }
    }

    public static long elapsedMillis(PendingUpload upload) {
        LocalDateTime start = upload.getCreatedAt();
        LocalDateTime end = upload.getConfirmedAt();
        return start == null || end == null ? 0 : Math.max(0, Duration.between(start, end).toMillis());
    }

    // Database polling also makes the SSE stream resilient when the webhook is handled by
    // a different application instance from the one holding this browser connection.
    @Scheduled(fixedRate = 2000)
    public void detectConfirmationFromDatabase() {
        for (String uploadId : emitters.keySet()) {
            repository.findById(uploadId)
                    .filter(PendingUpload::isConfirmed)
                    .ifPresent(upload -> publishCompleted(
                            uploadId,
                            elapsedMillis(upload),
                            upload.getLessonId()));
        }
    }

    @Scheduled(fixedRate = 15000)
    public void keepConnectionsAlive() {
        emitters.forEach((uploadId, subscribers) -> {
            for (SseEmitter emitter : subscribers) {
                try {
                    emitter.send(SseEmitter.event().comment("keep-alive"));
                } catch (IOException | IllegalStateException exception) {
                    remove(uploadId, emitter);
                    emitter.completeWithError(exception);
                }
            }
        });
    }

    private void send(SseEmitter emitter, UploadProgressEvent event) {
        try {
            emitter.send(SseEmitter.event().name("upload-progress").data(event, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException exception) {
            emitter.completeWithError(exception);
        }
    }

    private void remove(String uploadId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> subscribers = emitters.get(uploadId);
        if (subscribers != null) {
            subscribers.remove(emitter);
            if (subscribers.isEmpty()) emitters.remove(uploadId, subscribers);
        }
    }
}
