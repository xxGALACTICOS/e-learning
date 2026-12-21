package e_learning.demo.Course.sections.dto;

import e_learning.demo.Course.Section;

public record SectionResponse(String id, String courseId, String name, Integer position) {
    public static SectionResponse from(Section section) {
        return new SectionResponse(section.getId(), section.getCourseId(), section.getName(), section.getPosition());
    }
}
