package e_learning.demo.constants;

public enum GradeEnum {
        PRIMARY_3("الصف الثالث الابتدائي"),
        PRIMARY_4("الصف الرابع الابتدائي"),
        PRIMARY_5("الصف الخامس الابتدائي"),
        PRIMARY_6("الصف السادس الابتدائي"),

        PREP_1("الصف الأول الإعدادي"),
        PREP_2("الصف الثاني الإعدادي"),
        PREP_3("الصف الثالث الإعدادي"),

        SEC_1("الصف الأول الثانوي"),
        SEC_2("الصف الثاني الثانوي"),
        SEC_3("الصف الثالث الثانوي");

        private final String displayName;

        GradeEnum(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
}