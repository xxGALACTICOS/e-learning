package e_learning.demo.accesscode.dto;

import e_learning.demo.accesscode.AccessCode;

import java.time.LocalDateTime;

public record AccessCodeResponse(
        Long id,
        String code,
        String courseId,
        String batchId,
        boolean used,
        String usedBy,
        LocalDateTime usedAt,
        LocalDateTime createdAt) {

    public static AccessCodeResponse from(AccessCode accessCode) {
        String usedBy = null;
        if (accessCode.getUsedBy() != null) {
            usedBy = accessCode.getUsedBy().getUserAccount() != null
                    ? accessCode.getUsedBy().getUserAccount().getPhone()
                    : String.valueOf(accessCode.getUsedBy().getId());
        }
        return new AccessCodeResponse(
                accessCode.getId(),
                displayCode(accessCode.getCode()),
                accessCode.getCourse() != null ? accessCode.getCourse().getId() : null,
                accessCode.getBatchId(),
                accessCode.getUsedBy() != null || accessCode.getUsedAt() != null,
                usedBy,
                accessCode.getUsedAt(),
                accessCode.getCreatedAt());
    }

    /**
     * Codes are stored without separators so redemption can ignore dashes/spaces,
     * but they are presented in a human-friendly grouped format.
     */
    private static String displayCode(String rawCode) {
        if (rawCode == null || rawCode.length() != 12) {
            return rawCode;
        }
        return rawCode.substring(0, 4)
                + "-" + rawCode.substring(4, 8)
                + "-" + rawCode.substring(8, 12);
    }
}
