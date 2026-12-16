package e_learning.demo.teacher.invite;

import e_learning.demo.admin.Admin;
import e_learning.demo.admin.AdminRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import e_learning.demo.teacher.invite.dto.CompleteTeacherInviteRequest;
import e_learning.demo.teacher.invite.dto.CreateTeacherInviteRequest;
import e_learning.demo.teacher.invite.dto.TeacherInvitePublicResponse;
import e_learning.demo.teacher.invite.dto.TeacherInviteResponse;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class TeacherInviteService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int DEFAULT_EXPIRY_HOURS = 72;

    private final TeacherInviteRepository inviteRepository;
    private final AdminRepository adminRepository;
    private final TeacherRepository teacherRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.frontend-base-url:http://localhost:4200}")
    private String frontendBaseUrl;

    @Transactional
    public TeacherInviteResponse createInvite(CreateTeacherInviteRequest request, Long adminUserId) {
        Admin admin = adminRepository.findByUserAccount_Id(adminUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can create teacher invites."));

        String rawToken = generateToken();
        int hours = request.getExpiresInHours() != null ? request.getExpiresInHours() : DEFAULT_EXPIRY_HOURS;
        LocalDateTime now = LocalDateTime.now();

        TeacherInvite invite = new TeacherInvite();
        invite.setTokenHash(hashToken(rawToken));
        invite.setFirstName(trimToNull(request.getFirstName()));
        invite.setLastName(trimToNull(request.getLastName()));
        invite.setPhone(trimToNull(request.getPhone()));
        invite.setEmail(normalizeEmail(request.getEmail()));
        invite.setSubject(request.getSubject());
        invite.setNote(trimToNull(request.getNote()));
        invite.setCreatedBy(admin);
        invite.setExpiresAt(now.plusHours(hours));

        TeacherInvite saved = inviteRepository.save(invite);
        String signupUrl = buildSignupUrl(rawToken);

        return new TeacherInviteResponse(
                saved.getId(),
                rawToken,
                signupUrl,
                saved.getExpiresAt(),
                saved.getFirstName(),
                saved.getLastName(),
                saved.getPhone(),
                saved.getEmail(),
                saved.getSubject());
    }

    @Transactional(readOnly = true)
    public TeacherInvitePublicResponse getInvite(String rawToken) {
        TeacherInvite invite = findValidInvite(rawToken);
        return new TeacherInvitePublicResponse(
                true,
                invite.getExpiresAt(),
                invite.getFirstName(),
                invite.getLastName(),
                invite.getPhone(),
                invite.getEmail(),
                invite.getSubject());
    }

    @Transactional
    public TeacherInvitePublicResponse completeInvite(String rawToken, CompleteTeacherInviteRequest request) {
        TeacherInvite invite = findValidInviteForUpdate(rawToken);

        String phone = request.getPhone().trim();
        String email = normalizeEmail(request.getEmail());

        // If admin prefilled phone/email, enforce match to prevent token misuse.
        if (invite.getPhone() != null && !invite.getPhone().equals(phone)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phone number does not match this invite.");
        }
        if (invite.getEmail() != null && (email == null || !invite.getEmail().equalsIgnoreCase(email))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email does not match this invite.");
        }

        if (userRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This phone number is already registered.");
        }
        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered.");
        }

        UserAccount user = new UserAccount();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhone(phone);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.TEACHER);

        Teacher teacher = new Teacher();
        teacher.setUserAccount(user);
        teacher.setSubject(request.getSubject());
        teacher.setSpecialization(request.getSpecialization() != null && !request.getSpecialization().isBlank()
                ? request.getSpecialization().trim()
                : request.getSubject().name());
        teacher.setBio(trimToNull(request.getBio()));
        teacher.setStatus(TeacherStatus.APPROVED); // invited by admin -> approved
        teacher.setReviewedBy(invite.getCreatedBy());
        teacher.setReviewedAt(LocalDateTime.now());

        teacherRepository.save(teacher);

        invite.setUsedAt(LocalDateTime.now());
        invite.setUsedByPhone(phone);
        inviteRepository.save(invite);

        return new TeacherInvitePublicResponse(false, invite.getExpiresAt(), user.getFirstName(), user.getLastName(), user.getPhone(), user.getEmail(), request.getSubject());
    }

    private TeacherInvite findValidInvite(String rawToken) {
        TeacherInvite invite = inviteRepository.findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite not found or invalid."));
        validateInvite(invite);
        return invite;
    }

    private TeacherInvite findValidInviteForUpdate(String rawToken) {
        // Same lookup; pessimism not strictly required but token hash unique makes races unlikely.
        TeacherInvite invite = inviteRepository.findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite not found or invalid."));
        validateInvite(invite);
        return invite;
    }

    private void validateInvite(TeacherInvite invite) {
        LocalDateTime now = LocalDateTime.now();
        if (invite.isUsed()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This invite has already been used.");
        }
        if (invite.isExpired(now)) {
            throw new ResponseStatusException(HttpStatus.GONE, "This invite has expired.");
        }
    }

    private String buildSignupUrl(String rawToken) {
        String base = frontendBaseUrl == null ? "http://localhost:4200" : frontendBaseUrl.trim();
        while (base.endsWith("/")) base = base.substring(0, base.length() - 1);
        return base + "/signup?invite=" + rawToken;
    }

    private static String generateToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hashToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invite token is required.");
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.trim().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String normalizeEmail(String email) {
        String trimmed = trimToNull(email);
        return trimmed == null ? null : trimmed.toLowerCase();
    }
}
