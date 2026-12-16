package e_learning.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openAPI() {
        final String cookieScheme = "cookieAuth";
        return new OpenAPI()
                .info(new Info()
                        .title("E-Learning API")
                        .version("v1")
                        .description("""
                                API documentation for the e-learning platform.

                                ## Authentication
                                - Auth uses an **HttpOnly cookie** named `access_token` (JWT) set by `POST /api/auth/login` or `POST /api/auth/register`.
                                - Send requests with browser credentials/cookies (`credentials: include` / `withCredentials: true`). There is no Bearer header auth.
                                - Clear the session with `POST /api/auth/logout`.

                                ## Access control (summary)
                                - **Public:** `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/reset-password`, `/api/auth/otp/**`, `/api/v1/teachers/register`, `/api/v1/webhooks/**`, `/v3/api-docs/**`, `/swagger-ui/**`, `/api/v1/e2e/**`.
                                - **Any authenticated user:** `GET /api/auth/me`, `GET /api/v1/courses/*/lessons`, `GET /api/v1/courses/*/lessons/*`.
                                - **ADMIN:** `/api/v1/admin/**`, `POST /api/v1/access-codes`.
                                - **TEACHER (approved):** `GET /api/v1/teachers/me`.
                                - **ADMIN or TEACHER:** course/lesson authoring (`POST/PATCH/DELETE` courses & lessons), `POST /api/v1/uploads`, `POST /api/v1/courses/*/quizzes`, `GET /api/v1/grades`, `GET /api/v1/courses`, `GET /api/v1/courses/*`, `GET /api/v1/courses/materials`, `GET /api/v1/courses/*/materials`.
                                - **STUDENT:** `/api/v1/students/**`, `/api/v1/enrollments/**`, `/api/v1/access-codes/redeem`, progress/complete/quiz endpoints, `GET /api/v1/courses/*/lessons/*/watch`.
                                - All other endpoints are denied by default.
                                """))
                .components(new Components().addSecuritySchemes(cookieScheme,
                        new SecurityScheme()
                                .name("access_token")
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE)
                                .description("JWT stored in HttpOnly cookie 'access_token'. Obtain it via /api/auth/login or /api/auth/register.")));
    }
}
