package e_learning.demo.Course;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/** Keeps course-name uniqueness scoped to the owner and aligned with soft deletion. */
@Configuration
public class CourseSchemaConfig {

    @Bean
    ApplicationRunner migrateCourseNameUniqueness(JdbcTemplate jdbcTemplate) {
        return args -> {
            // Remove the former global name+grade constraint/index.
            jdbcTemplate.execute("ALTER TABLE courses DROP CONSTRAINT IF EXISTS uk_course_name_grade");
            jdbcTemplate.execute("DROP INDEX IF EXISTS uk_course_name_grade_active");

            // Admin-created courses (teacher_id IS NULL) share one namespace; each
            // instructor gets an independent namespace. LOWER(name) matches the
            // case-insensitive duplicate check in CourseRepository.
            jdbcTemplate.execute(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uk_course_owner_name_grade_active "
                            + "ON courses (LOWER(name), grade, COALESCE(teacher_id, 0)) "
                            + "WHERE deleted_at IS NULL");
        };
    }
}
