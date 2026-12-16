package e_learning.demo.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
public class AuthCookieService {

    public static final String COOKIE_NAME = "access_token";

    private final long expirationMs;
    private final boolean secure;
    private final String sameSite;
    private final String path;

    public AuthCookieService(
            @Value("${jwt.expiration-ms:86400000}") long expirationMs,
            @Value("${app.auth.cookie.secure:false}") boolean secure,
            @Value("${app.auth.cookie.same-site:Lax}") String sameSite,
            @Value("${app.auth.cookie.path:/}") String path) {
        this.expirationMs = expirationMs;
        this.secure = secure;
        this.sameSite = sameSite;
        this.path = path;
    }

    public ResponseCookie create(String token) {
        return base(token)
                .maxAge(java.time.Duration.ofMillis(expirationMs))
                .build();
    }

    public ResponseCookie clear() {
        return base("")
                .maxAge(java.time.Duration.ZERO)
                .build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path(path);
    }
}
