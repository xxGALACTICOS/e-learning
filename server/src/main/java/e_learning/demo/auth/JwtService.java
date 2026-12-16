package e_learning.demo.auth;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expiration;

    public JwtService(
        @Value("${jwt.secret:}") String encodedSecret,
        @Value("${jwt.expiration-ms:86400000}") long expiration
    ) {
        if (encodedSecret == null || encodedSecret.isBlank()) {
            throw new IllegalStateException(
                "JWT_SECRET must be configured with a Base64-encoded random secret."
            );
        }

        byte[] secretBytes = Decoders.BASE64.decode(encodedSecret);

        if (secretBytes.length < 32) {
            throw new IllegalStateException(
                "JWT_SECRET must decode to at least 32 bytes."
            );
        }

        this.signingKey = Keys.hmacShaKeyFor(secretBytes);
        this.expiration = expiration;
    }

    public String generateToken(Long userId) {
        Date issuedAt = new Date();
        Date expiresAt = new Date(issuedAt.getTime() + expiration);

        return Jwts.builder()
            .subject(userId.toString())
            .issuedAt(issuedAt)
            .expiration(expiresAt)
            .signWith(signingKey)
            .compact();
    }

    public Long extractUserId(String token) {
        String subject = Jwts.parser()
            .verifyWith(signingKey)
            .build()
            .parseSignedClaims(token)
            .getPayload()
            .getSubject();

        return Long.valueOf(subject);
    }
}
