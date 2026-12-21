package e_learning.demo.teacher;

import e_learning.demo.teacher.dto.TeacherDirectoryResponse;
import e_learning.demo.teacher.dto.TeacherProfileResponse;
import e_learning.demo.teacher.dto.TeacherPublicProfileResponse;
import e_learning.demo.teacher.dto.UpdateTeacherProfileRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
@Tag(name = "Teachers", description = "Teacher directory, public profile, and self-service profile endpoints.")
public class TeacherController {

    private final TeacherService teacherService;

    @GetMapping
    @Operation(summary = "List approved teachers (public)",
            description = "Returns public profile fields for approved teachers only. Does not expose private contact details.")
    @ApiResponse(responseCode = "200", description = "Approved teacher directory")
    public ResponseEntity<List<TeacherDirectoryResponse>> getPublicDirectory() {
        return ResponseEntity.ok(teacherService.getPublicDirectory());
    }

    @GetMapping("/me")
    @Operation(summary = "Get my teacher profile",
            description = "Protected: TEACHER (cookieAuth, approved). Returns the authenticated teacher's profile.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profile", content = @Content(schema = @Schema(implementation = TeacherProfileResponse.class))),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not TEACHER", content = @Content),
            @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content)
    })
    public ResponseEntity<TeacherProfileResponse> getMyProfile(
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.ok(teacherService.getProfile(Long.valueOf(principal)));
    }

    @PatchMapping("/me")
    @Operation(summary = "Update my teacher profile",
            description = "Protected: TEACHER (cookieAuth, approved). Persists bio, specialization, profile image URL, and teaching details.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<TeacherProfileResponse> updateMyProfile(
            @AuthenticationPrincipal String principal,
            @Valid @RequestBody UpdateTeacherProfileRequest request) {
        return ResponseEntity.ok(teacherService.updateMyProfile(Long.valueOf(principal), request));
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload my teacher profile image",
            description = "Protected: TEACHER (cookieAuth, approved). Uploads a PNG, JPEG, or WebP avatar up to 5 MB.",
            security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<TeacherProfileResponse> uploadMyAvatar(
            @AuthenticationPrincipal String principal,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.ok(teacherService.uploadMyAvatar(Long.valueOf(principal), file));
    }

    @GetMapping("/{id:\\d+}")
    @Operation(summary = "Get public teacher profile and published courses",
            description = "Returns public-only profile details and published courses for an approved teacher.")
    public ResponseEntity<TeacherPublicProfileResponse> getPublicProfile(@PathVariable Long id) {
        return ResponseEntity.ok(teacherService.getPublicProfile(id));
    }

    @GetMapping("/{id:\\d+}/avatar")
    @Operation(summary = "Get public teacher profile image")
    public ResponseEntity<Resource> getPublicAvatar(@PathVariable Long id) {
        var download = teacherService.loadPublicAvatar(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .cacheControl(CacheControl.noCache())
                .body(download.resource());
    }
}
