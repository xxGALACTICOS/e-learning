package e_learning.demo.Course.dtos;

import e_learning.demo.constants.GradeEnum;

public record CreateCourseRequest(
        String name,
        String description,
        GradeEnum grade,
        Integer price,
        String coverImage) {
}
