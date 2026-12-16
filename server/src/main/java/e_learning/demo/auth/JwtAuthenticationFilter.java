package e_learning.demo.auth;

import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccountRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserAccountRepository userRepository;

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain chain
    ) throws ServletException, IOException {
        String token = extractTokenFromCookie(request);

        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Long userId = jwtService.extractUserId(token);

                userRepository.findByIdAndDeletedAtIsNull(userId).ifPresent(user -> {
                    // Student controllers currently use the student's phone as the principal.
                    String principal = user.getRole() == Role.STUDENT
                        ? user.getPhone()
                        : user.getId().toString();

                    if (principal == null) {
                        return;
                    }

                    var authentication = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(
                            new SimpleGrantedAuthority("ROLE_" + user.getRole().name())
                        )
                    );

                    // Keep the application-specific user details used by @CurrentUser.
                    authentication.setDetails(
                        new AuthenticatedUser(user.getId(), user.getPhone(), user.getRole())
                    );

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                });
            } catch (JwtException | IllegalArgumentException exception) {
                SecurityContextHolder.clearContext();
            }
        }

        chain.doFilter(request, response);
    }

    private String extractTokenFromCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        return Arrays.stream(cookies)
                .filter(c -> AuthCookieService.COOKIE_NAME.equals(c.getName()))
                .map(Cookie::getValue)
                .filter(v -> v != null && !v.isBlank())
                .findFirst()
                .orElse(null);
    }
}
