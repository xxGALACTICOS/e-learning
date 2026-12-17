package e_learning.demo.Lesson;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * Mints and validates short-lived, user-bound HMAC tokens for streaming protected lesson materials.
 * Even if a student copies a stream URL from DevTools, it cannot be used by another user account,
 * expires quickly, and requires the original HttpOnly JWT cookie.
 */
@Service
public class StreamTokenService {

    private static final String PURPOSE_CLAIM = "purpose";
    private static final String PURPOSE_VALUE = "material_stream";
    private static final String COURSE_CLAIM = "courseId";
    private static final String LESSON_CLAIM = "lessonId";

    private final SecretKey signingKey;
    private final long ttlSeconds;

    public StreamTokenService(
            @Value("${jwt.secret:}") String encodedSecret,
            @Value("${app.media.stream-token-ttl-seconds:180}") long ttlSeconds) {
        if (encodedSecret == null || encodedSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET must be configured with a Base64-encoded random secret.");
        }
        byte[] secretBytes = Decoders.BASE64.decode(encodedSecret);
        if (secretBytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET must decode to at least 32 bytes.");
        }
        this.signingKey = Keys.hmacShaKeyFor(secretBytes);
        this.ttlSeconds = Math.max(30L, ttlSeconds);
    }

    public long getTtlSeconds() {
        return this.ttlSeconds;
    }

    public String generateStreamToken(Long userId, String courseId, String lessonId) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + this.ttlSeconds * 1000L);

        return Jwts.builder()
                .subject(String.valueOf(userId))
                .claim(PURPOSE_CLAIM, PURPOSE_VALUE)
                .claim(COURSE_CLAIM, courseId)
                .claim(LESSON_CLAIM, lessonId)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(this.signingKey)
                .compact();
    }

    public void validateStreamToken(
            String token,
            Long expectedUserId,
            String expectedCourseId,
            String expectedLessonId) {
        if (!StringUtils.hasText(token)) {
            throw new AccessDeniedException("Missing protected stream token.");
        }
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(this.signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String purpose = claims.get(PURPOSE_CLAIM, String.class);
            String subject = claims.getSubject();
            String courseId = claims.get(COURSE_CLAIM, String.class);
            String lessonId = claims.get(LESSON_CLAIM, String.class);

            if (!PURPOSE_VALUE.equals(purpose)
                    || !String.valueOf(expectedUserId).equals(subject)
                    || !expectedCourseId.equals(courseId)
                    || !expectedLessonId.equals(lessonId)) {
                throw new AccessDeniedException("Stream token does not match the current user or lesson.");
            }
        } catch (JwtException | IllegalArgumentException ex) {
            throw new AccessDeniedException("Stream token is invalid or expired.");
        }
    }
}
