package e_learning.demo.teacher.dto;

import e_learning.demo.constants.SubjectEnum;

/** Safe, public-facing teacher data. Never exposes account contact details. */
public record TeacherDirectoryResponse(
        Long id,
        String firstName,
        String lastName,
        String specialization,
        String bio,
        SubjectEnum subject,
        String profileImageUrl,
        long publishedCourseCount) {
}
