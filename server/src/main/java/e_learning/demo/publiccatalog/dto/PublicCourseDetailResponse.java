package e_learning.demo.publiccatalog.dto;

import java.util.List;

import e_learning.demo.Lesson.dtos.LessonDetailResponse;

public record PublicCourseDetailResponse(
        PublicCourseResponse course,
        List<LessonDetailResponse> lessons) {
}
