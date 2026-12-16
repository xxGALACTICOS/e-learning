package e_learning.demo.config;

import e_learning.demo.auth.JwtAuthenticationFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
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

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth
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
                // Public discovery endpoints (published courses + approved instructors).
                .requestMatchers(HttpMethod.GET, "/api/v1/public/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/teachers/register").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/teachers/invites/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/teachers/invites/*/complete").permitAll()
                // E2E test endpoints and API documentation from the original repository.
                .requestMatchers("/api/v1/e2e/**").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                // Administrative endpoints.
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                // Teacher profile endpoints.
                .requestMatchers(HttpMethod.GET, "/api/v1/teachers/me").hasRole("TEACHER")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/teachers/me").hasRole("TEACHER")
                // Homework submissions: students submit/read their own, staff list/grade.
                .requestMatchers(HttpMethod.POST, "/api/v1/lessons/*/homework").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET, "/api/v1/lessons/*/homework/me").hasRole("STUDENT")
                .requestMatchers(HttpMethod.DELETE, "/api/v1/lessons/*/homework/me").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET, "/api/v1/homework/me").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/homework/submissions",
                    "/api/v1/homework/submissions").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/homework/submissions/*")
                    .hasAnyRole("ADMIN", "TEACHER")
                // Homework file upload intent (student) and local S3 confirmation (staff).
                .requestMatchers(HttpMethod.POST, "/api/v1/uploads/homework").hasRole("STUDENT")
                .requestMatchers(HttpMethod.POST, "/api/v1/uploads/confirm").hasAnyRole("ADMIN", "TEACHER")
                // Instructor progress analytics.
                .requestMatchers(HttpMethod.GET, "/api/v1/instructor/**").hasAnyRole("ADMIN", "TEACHER")
                // Course and lesson authoring remains available to teachers and admins.
                .requestMatchers(HttpMethod.POST,
                    "/api/v1/courses",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/quizzes",
                    "/api/v1/uploads").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH,
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*").hasAnyRole("ADMIN", "TEACHER")
                // Quiz editing/loading with answer key for instructors/admins.
                .requestMatchers(HttpMethod.GET, "/api/v1/courses/*/quizzes/*")
                    .hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH, "/api/v1/courses/*/quizzes/*")
                    .hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.DELETE,
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.POST, "/api/v1/access-codes/generate").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/v1/access-codes").hasRole("ADMIN")
                // Student-only operations.
                .requestMatchers(
                    "/api/v1/students/**",
                    "/api/v1/enrollments/**",
                    "/api/v1/access-codes/redeem",
                    "/api/v1/courses/*/progress",
                    "/api/v1/lessons/*/complete",
                    "/api/v1/lessons/*/quiz/**",
                    "/api/v1/lessons/*/quiz").hasRole("STUDENT")
                // Staff catalog management endpoints.
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses",
                    "/api/v1/courses/materials").hasAnyRole("ADMIN", "TEACHER")
                // Authenticated course/lesson reading; controllers additionally
                // require enrollment for STUDENT callers.
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/materials",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/lessons/*").authenticated()
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/grades").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/lessons/*/watch").hasRole("STUDENT")
                .anyRequest().denyAll()
            )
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
            "Authorization", "Content-Type", "Idempotency-Key", "Accept", "Origin", "X-Requested-With"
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
