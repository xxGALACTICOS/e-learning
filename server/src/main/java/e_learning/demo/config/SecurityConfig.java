package e_learning.demo.config;

import e_learning.demo.auth.JwtAuthenticationFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${app.e2e.enabled:false}")
    private boolean e2eEnabled;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> {
                auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // Public authentication flows, including OTP signup and password reset.
                .requestMatchers(
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/auth/logout",
                    "/api/auth/reset-password",
                    "/api/auth/otp/**"
                ).permitAll()
                .requestMatchers("/api/v1/webhooks/**").permitAll()
                // Teacher self-service endpoints must be matched before public /api/v1/teachers/{id}.
                .requestMatchers(HttpMethod.GET, "/api/v1/teachers/me", "/api/v1/teachers/me/students").hasRole("TEACHER")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/teachers/me").hasRole("TEACHER")
                .requestMatchers(HttpMethod.POST, "/api/v1/teachers/me/avatar").hasRole("TEACHER")
                // Public read-only discovery endpoints; teacher account data and authoring stay protected.
                .requestMatchers(HttpMethod.GET,
                        "/api/v1/teachers",
                        "/api/v1/teachers/*",
                        "/api/v1/teachers/*/avatar",
                        "/api/v1/catalog/stats",
                        "/api/v1/catalog/courses",
                        "/api/v1/catalog/courses/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/teachers/invites/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/teachers/invites/*/complete").permitAll();
                if (e2eEnabled) {
                    // E2E test endpoints are explicitly gated for development/testing only.
                    auth.requestMatchers("/api/v1/e2e/**").permitAll();
                }
                auth
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                // Administrative endpoints.
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                // Course and lesson authoring remains available to teachers and admins.
                .requestMatchers(HttpMethod.GET, "/api/v1/uploads/*/events").hasAnyRole("ADMIN", "TEACHER")
                // Teacher previews are distinct from the student-only watch endpoint.
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/lessons/*/preview",
                    "/api/v1/courses/*/quizzes/*/preview").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/sections",
                    "/api/v1/courses/*/sections/*").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.POST,
                    "/api/v1/courses/*/sections",
                    "/api/v1/courses",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/quizzes",
                    "/api/v1/uploads",
                    "/api/v1/uploads/confirm").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PUT, "/api/v1/courses/*/quizzes/*").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH,
                    "/api/v1/courses/*/sections/*",
                    "/api/v1/courses/*/status",
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*",
                    "/api/v1/courses/*/lessons/*/material").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.DELETE,
                    "/api/v1/courses/*/sections/*",
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*",
                    "/api/v1/courses/*/lessons/*/material").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.POST, "/api/v1/access-codes/generate").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/v1/access-codes").hasRole("ADMIN")
                // Instructor analytics & homework grading endpoints for teachers and admins (ownership enforced in service).
                .requestMatchers(HttpMethod.GET, "/api/v1/instructor/**").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.GET, "/api/v1/homework-submissions").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/homework-submissions/*/grade").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.GET, "/api/v1/homework-submissions/*/file").authenticated()
                // Student-only operations.
                .requestMatchers(
                    "/api/v1/students/**",
                    "/api/v1/enrollments/**",
                    "/api/v1/access-codes/redeem",
                    "/api/v1/courses/*/progress",
                    "/api/v1/lessons/*/complete",
                    "/api/v1/lessons/*/homework/**",
                    "/api/v1/lessons/*/quiz/**",
                    "/api/v1/lessons/*/quiz").hasRole("STUDENT")
                // Authenticated catalog and lesson-reading endpoints.
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses",
                    "/api/v1/courses/materials",
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/materials",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/lessons/*").authenticated()
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/grades").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/lessons/*/watch").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/lessons/*/stream").authenticated()
                .anyRequest().denyAll();
            })
            .exceptionHandling(exception -> exception
                .authenticationEntryPoint((request, response, ex) ->
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED)
                )
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
            "http://localhost:4200",
            "http://127.0.0.1:4200"
        ));
        configuration.setAllowedMethods(
            List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        );
        configuration.setAllowedHeaders(List.of(
            "Authorization", "Content-Type", "Idempotency-Key", "Accept", "Origin", "X-Requested-With", "Range"
        ));
        configuration.setExposedHeaders(List.of(
            "Content-Range", "Accept-Ranges", "Content-Length"
        ));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration() {
        FilterRegistrationBean<JwtAuthenticationFilter> registration =
            new FilterRegistrationBean<>(jwtAuthenticationFilter);
        registration.setEnabled(false);
        return registration;
    }
}
