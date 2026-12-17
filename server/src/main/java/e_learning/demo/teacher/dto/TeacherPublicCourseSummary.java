package e_learning.demo.teacher.dto;

import e_learning.demo.constants.GradeEnum;

public record TeacherPublicCourseSummary(
        String id,
        String name,
        String description,
        GradeEnum grade,
        int price,
        String coverImage,
        String subject
) {
}
