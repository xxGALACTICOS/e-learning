package e_learning.demo.teacher;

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
public class TeacherAvatarStorageService {

    public static final long MAX_AVATAR_SIZE_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/webp"
    );

    private final Path storageRoot;

    public TeacherAvatarStorageService(
            @Value("${app.avatar.storage-dir:./storage/avatars}") String storageDir) {
        this.storageRoot = Paths.get(storageDir).toAbsolutePath().normalize();
    }

    public StoredAvatar store(Long teacherId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select an image file to upload.");
        }
        if (file.getSize() > MAX_AVATAR_SIZE_BYTES) {
            throw new BadRequestException("Profile image must be 5 MB or smaller.");
        }

        String originalName = file.getOriginalFilename() == null ? "avatar.png" : file.getOriginalFilename();
        String contentType = resolveValidatedContentType(file.getContentType(), originalName);
        String ext = switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };

        String storageKey = "teacher-" + teacherId + "-" + UUID.randomUUID() + ext;
        Path target = resolveSafePath(storageKey);
        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Could not save profile image.", ex);
        }

        return new StoredAvatar(storageKey, contentType);
    }

    public Resource loadAsResource(String storageKey) {
        Path filePath = resolveSafePath(storageKey);
        if (!Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            throw new EntityNotFoundException("Teacher profile image not found.");
        }
        return new FileSystemResource(filePath);
    }

    public void deleteQuietly(String storageKey) {
        if (!StringUtils.hasText(storageKey)) return;
        try {
            Files.deleteIfExists(resolveSafePath(storageKey));
        } catch (Exception ignored) {
        }
    }

    private Path resolveSafePath(String storageKey) {
        Path resolved = storageRoot.resolve(storageKey).normalize();
        if (!resolved.startsWith(storageRoot)) {
            throw new BadRequestException("Invalid avatar path.");
        }
        return resolved;
    }

    private String resolveValidatedContentType(String rawContentType, String fileName) {
        String normalizedType = rawContentType == null ? "" : rawContentType.trim().toLowerCase(Locale.ROOT);
        if (ALLOWED_CONTENT_TYPES.contains(normalizedType)) {
            return normalizedType;
        }
        String lower = fileName.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        throw new BadRequestException("Unsupported image format. Upload a PNG, JPEG, or WebP image.");
    }

    public record StoredAvatar(String storageKey, String contentType) {}
}
