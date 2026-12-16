package e_learning.demo.auth;

import e_learning.demo.auth.dto.AuthResponse;
import e_learning.demo.auth.dto.LoginRequest;
import e_learning.demo.auth.dto.RegisterRequest;
import e_learning.demo.auth.dto.ResetPasswordRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Authentication endpoints. Login/register set an HttpOnly JWT cookie (access_token); logout clears it.")
public class AuthController {

    private final AuthService authService;
    private final AuthCookieService authCookieService;

    @PostMapping("/register")
    @Operation(summary = "Register a student", description = "Public. Registers a new STUDENT (requires a verified OTP ticket) and sets the HttpOnly access_token cookie.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Registered; auth cookie set", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request / invalid verification ticket", content = @Content),
            @ApiResponse(responseCode = "409", description = "Phone already registered", content = @Content)
    })
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthService.AuthResult result = authService.register(request);
        ResponseCookie cookie = authCookieService.create(result.token());
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.response());
    }

    @PostMapping("/login")
    @Operation(summary = "Login", description = "Public. Authenticates by phone/email + password and sets the HttpOnly access_token cookie.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Authenticated; auth cookie set", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "401", description = "Invalid credentials", content = @Content),
            @ApiResponse(responseCode = "403", description = "Teacher account not approved", content = @Content)
    })
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthService.AuthResult result = authService.login(request);
        ResponseCookie cookie = authCookieService.create(result.token());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.response());
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout", description = "Public. Clears the access_token cookie.")
    @ApiResponse(responseCode = "204", description = "Logged out (cookie cleared)")
    public ResponseEntity<Void> logout() {
        ResponseCookie cookie = authCookieService.clear();
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .build();
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password", description = "Public. Resets password using a verified PASSWORD_RESET OTP ticket.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Password reset"),
            @ApiResponse(responseCode = "400", description = "Invalid request / invalid verification ticket", content = @Content),
            @ApiResponse(responseCode = "401", description = "Account not found", content = @Content)
    })
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user",
            description = "Protected: any authenticated user (cookieAuth). Returns the current user profile based on the access_token cookie.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Current user", content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content)
    })
    public ResponseEntity<AuthResponse> me(@Parameter(hidden = true) @CurrentUser AuthenticatedUser currentUser) {
        return ResponseEntity.ok(authService.me(currentUser.id()));
    }
}
