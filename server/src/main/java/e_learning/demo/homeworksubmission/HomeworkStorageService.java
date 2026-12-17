package e_learning.demo.homeworksubmission;

import e_learning.demo.common.BadRequestException;
import jakarta.persistence.EntityNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class HomeworkStorageService {

    public static final long MAX_FILE_SIZE_BYTES = 10L * 1024L * 1024L;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg"
    );
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".png", ".jpg", ".jpeg");

    private final Path storageRoot;

    public HomeworkStorageService(
            @Value("${app.homework.storage-dir:./storage/homework}") String storageDir) {
        this.storageRoot = Paths.get(storageDir).toAbsolutePath().normalize();
    }

    public StoredHomeworkFile store(String courseId, String lessonId, Long studentId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please attach a homework file.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("Homework files must be 10 MB or smaller.");
        }

        String originalName = sanitizeFileName(file.getOriginalFilename());
        String contentType = resolveValidatedContentType(file.getContentType(), originalName);
        String storageKey = "%s/%s/%d-%s-%s".formatted(
                sanitizeSegment(courseId),
                sanitizeSegment(lessonId),
                studentId,
                UUID.randomUUID(),
                originalName);

        Path target = resolveSafePath(storageKey);
        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Could not store homework submission file.", ex);
        }

        return new StoredHomeworkFile(storageKey, originalName, contentType, file.getSize());
    }

    public Resource loadAsResource(String storageKey) {
        Path filePath = resolveSafePath(storageKey);
        if (!Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            throw new EntityNotFoundException("Submitted homework file not found.");
        }
        return new FileSystemResource(filePath);
    }

    public void deleteQuietly(String storageKey) {
        if (!StringUtils.hasText(storageKey)) return;
        try {
            Path filePath = resolveSafePath(storageKey);
            Files.deleteIfExists(filePath);
        } catch (Exception ignored) {
            // Best-effort cleanup of replaced or removed file.
        }
    }

    private Path resolveSafePath(String storageKey) {
        Path resolved = storageRoot.resolve(storageKey).normalize();
        if (!resolved.startsWith(storageRoot)) {
            throw new BadRequestException("Invalid file path.");
        }
        return resolved;
    }

    private String resolveValidatedContentType(String rawContentType, String fileName) {
        String lowerName = fileName.toLowerCase(Locale.ROOT);
        boolean allowedExtension = ALLOWED_EXTENSIONS.stream().anyMatch(lowerName::endsWith);
        String normalizedType = rawContentType == null ? "" : rawContentType.trim().toLowerCase(Locale.ROOT);

        if (ALLOWED_CONTENT_TYPES.contains(normalizedType)) {
            return normalizedType;
        }
        if (allowedExtension) {
            if (lowerName.endsWith(".pdf")) return "application/pdf";
            if (lowerName.endsWith(".png")) return "image/png";
            return "image/jpeg";
        }
        throw new BadRequestException("Unsupported file type. Upload a PDF, PNG, or JPEG file.");
    }

    private String sanitizeFileName(String raw) {
        String candidate = raw == null ? "homework.pdf" : raw.replace('\\', '/');
        candidate = candidate.substring(candidate.lastIndexOf('/') + 1).trim();
        candidate = candidate.replaceAll("[^\\p{L}\\p{N}._-]", "_");
        if (candidate.isBlank() || candidate.equals(".") || candidate.equals("..")) {
            candidate = "homework.pdf";
        }
        return candidate.length() > 120 ? candidate.substring(candidate.length() - 120) : candidate;
    }

    private String sanitizeSegment(String value) {
        return value.replaceAll("[^a-zA-Z0-9_-]", "_");
    }

    public record StoredHomeworkFile(String storageKey, String fileName, String contentType, long sizeBytes) {}
}
