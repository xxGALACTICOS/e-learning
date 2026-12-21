package e_learning.demo.teacher.invite.dto;

import e_learning.demo.constants.SubjectEnum;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateTeacherInviteRequest {
    @Schema(description = "Optional prefill first name", example = "Ahmed")
    @Size(max = 100)
    private String firstName;

    @Schema(description = "Optional prefill last name", example = "Hassan")
    @Size(max = 100)
    private String lastName;

    @Schema(description = "Optional prefill phone (Egyptian mobile)", example = "01012345678")
    @Pattern(regexp = "^01[0125]\\d{8}$", message = "Phone number must be a valid Egyptian mobile number (11 digits).")
    private String phone;

    @Schema(description = "Optional prefill subject")
    private SubjectEnum subject;

    @Schema(description = "Optional internal note (not shown publicly)")
    @Size(max = 1000)
    private String note;

    @Schema(description = "Frontend origin used to generate the shareable signup URL.", example = "https://academy.example.com")
    @Pattern(regexp = "^https?://[^\\s/?#]+/?$", message = "Frontend URL must be a valid HTTP(S) origin.")
    private String frontendBaseUrl;

    @Schema(description = "Invite validity in hours (default 72)", example = "72")
    @Min(1)
    private Integer expiresInHours;
}
