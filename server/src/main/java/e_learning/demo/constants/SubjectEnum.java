package e_learning.demo.constants;

public enum SubjectEnum {
    MATHEMATICS("Mathematics"),
    ARABIC("Arabic"),
    ENGLISH("English"),
    SCIENCE("Science"),
    SOCIAL_STUDIES("Social Studies");

    private final String displayName;

    SubjectEnum(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
