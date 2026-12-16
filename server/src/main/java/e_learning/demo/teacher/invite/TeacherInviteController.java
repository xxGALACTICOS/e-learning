package e_learning.demo.teacher.invite;

import e_learning.demo.teacher.invite.dto.CompleteTeacherInviteRequest;
import e_learning.demo.teacher.invite.dto.CreateTeacherInviteRequest;
import e_learning.demo.teacher.invite.dto.TeacherInvitePublicResponse;
import e_learning.demo.teacher.invite.dto.TeacherInviteResponse;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@Tag(name = "Teacher Invites", description = "Admin-created teacher signup invites and public invite completion.")
public class TeacherInviteController {

    private final TeacherInviteService teacherInviteService;

    @PostMapping("/api/v1/admin/teachers/invites")
    @Operation(summary = "Create teacher invite (admin)",
            description = "Protected: ADMIN (cookieAuth). Creates a one-time teacher signup invite and returns the token + generated signup URL.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Invite created", content = @Content(schema = @Schema(implementation = TeacherInviteResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content)
    })
    public ResponseEntity<TeacherInviteResponse> createInvite(
            @Valid @RequestBody(required = false) CreateTeacherInviteRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal String principal) {
        CreateTeacherInviteRequest body = request == null ? new CreateTeacherInviteRequest() : request;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(teacherInviteService.createInvite(body, Long.valueOf(principal)));
    }

    @GetMapping("/api/v1/teachers/invites/{token}")
    @Operation(summary = "Validate teacher invite token (public)",
            description = "Public. Validates a teacher invite token and returns prefilled invite data for the signup form.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Invite is valid", content = @Content(schema = @Schema(implementation = TeacherInvitePublicResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid token", content = @Content),
            @ApiResponse(responseCode = "404", description = "Invite not found/invalid", content = @Content),
            @ApiResponse(responseCode = "409", description = "Invite already used", content = @Content),
            @ApiResponse(responseCode = "410", description = "Invite expired", content = @Content)
    })
    public ResponseEntity<TeacherInvitePublicResponse> getInvite(@PathVariable String token) {
        return ResponseEntity.ok(teacherInviteService.getInvite(token));
    }

    @PostMapping("/api/v1/teachers/invites/{token}/complete")
    @Operation(summary = "Complete teacher signup via invite (public)",
            description = "Public. Validates the invite token and creates/approves the teacher account using the submitted form data. Token is one-time use.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Teacher account created", content = @Content(schema = @Schema(implementation = TeacherInvitePublicResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request/token mismatch", content = @Content),
            @ApiResponse(responseCode = "404", description = "Invite not found/invalid", content = @Content),
            @ApiResponse(responseCode = "409", description = "Invite used / phone or email conflict", content = @Content),
            @ApiResponse(responseCode = "410", description = "Invite expired", content = @Content)
    })
    public ResponseEntity<TeacherInvitePublicResponse> completeInvite(
            @PathVariable String token,
            @Valid @RequestBody CompleteTeacherInviteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(teacherInviteService.completeInvite(token, request));
    }
}
