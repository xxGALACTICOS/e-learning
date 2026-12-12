package e_learning.demo.config;

import e_learning.demo.auth.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.DispatcherType;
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
import java.util.List;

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
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
                .requestMatchers("/api/v1/webhooks/**").permitAll()
                // E2E test endpoints (no auth) - for local flow testing only.
                .requestMatchers("/api/v1/e2e/**").permitAll()
                // OpenAPI / Swagger UI
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                // Administrative / teacher write operations
                .requestMatchers(HttpMethod.POST,
                    "/api/v1/courses",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/quizzes",
                    "/api/v1/uploads").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.PATCH,
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.DELETE,
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons/*").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers(HttpMethod.POST, "/api/v1/access-codes").hasRole("ADMIN")
                // Student operations
                .requestMatchers(
                    "/api/v1/students/**",
                    "/api/v1/enrollments/**",
                    "/api/v1/access-codes/redeem",
                    "/api/v1/courses/*/progress",
                    "/api/v1/lessons/*/complete",
                    "/api/v1/lessons/*/quiz/**",
                    "/api/v1/lessons/*/quiz").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses",
                    "/api/v1/courses/*",
                    "/api/v1/courses/*/lessons",
                    "/api/v1/courses/*/lessons/*").authenticated()
                .requestMatchers(HttpMethod.GET,
                    "/api/v1/courses/*/lessons/*/watch").hasRole("STUDENT")
                .anyRequest().denyAll())
            .exceptionHandling(exception -> exception
                .authenticationEntryPoint((request, response, ex) ->
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
            .addFilterBefore(jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
                "http://localhost:4200",
                "http://127.0.0.1:4200"));
        configuration.setAllowedMethods(
            List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Idempotency-Key",
                "Accept",
                "Origin",
                "X-Requested-With"));
        configuration.setAllowCredentials(false);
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
