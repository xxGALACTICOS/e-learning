package e_learning.demo.publiccatalog.dto;

import java.util.List;

import e_learning.demo.teacher.dto.TeacherPublicResponse;

public record PublicInstructorDetailResponse(
        TeacherPublicResponse instructor,
        List<PublicCourseResponse> courses) {
}
