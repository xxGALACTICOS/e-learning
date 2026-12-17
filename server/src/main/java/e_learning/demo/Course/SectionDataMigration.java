package e_learning.demo.Course;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * One-time compatibility migration: convert the old lesson.section_name and pending_uploads.section_name
 * columns into section foreign keys, then remove obsolete string/email columns.
 */
@Component
public class SectionDataMigration implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;

    public SectionDataMigration(JdbcTemplate jdbc, SectionRepository sectionRepository,
            CourseRepository courseRepository) {
        this.jdbc = jdbc;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Map<String, Section> sections = new LinkedHashMap<>();
        backfillLegacySections("lessons", "id", "course_id", sections);
        backfillLegacySections("pending_uploads", "id", "course_id", sections);
        dropColumnIfPresent("lessons", "section_name");
        dropColumnIfPresent("pending_uploads", "section_name");
        dropColumnIfPresent("users", "email");
        dropColumnIfPresent("teacher_invites", "email");

        if (columnExists("lessons", "section_id") && jdbc.queryForObject(
                "select count(*) from lessons where section_id is null", Long.class) == 0) {
            jdbc.execute("alter table lessons alter column section_id set not null");
        }
        if (columnExists("pending_uploads", "section_id") && jdbc.queryForObject(
                "select count(*) from pending_uploads where section_id is null", Long.class) == 0) {
            jdbc.execute("alter table pending_uploads alter column section_id set not null");
        }
    }

    private void backfillLegacySections(String table, String idColumn, String courseColumn,
            Map<String, Section> cache) {
        if (!tableExists(table) || !columnExists(table, "section_name") || !columnExists(table, "section_id")) return;
        List<LegacyRow> rows = jdbc.query(
                "select " + idColumn + ", " + courseColumn + ", section_name from " + table + " where section_id is null",
                (rs, rowNum) -> new LegacyRow(rs.getString(1), rs.getString(2), rs.getString(3)));
        for (LegacyRow row : rows) {
            String name = row.sectionName() == null || row.sectionName().isBlank() ? "General" : row.sectionName().trim();
            String key = row.courseId() + "::" + name.toLowerCase();
            Section section = cache.get(key);
            if (section == null) {
                section = sectionRepository.findByCourse_IdAndNameIgnoreCase(row.courseId(), name).orElseGet(() -> {
                    Course course = courseRepository.findById(row.courseId()).orElseThrow();
                    int position = sectionRepository.findByCourse_IdOrderByPositionAsc(row.courseId()).size() + 1;
                    return sectionRepository.saveAndFlush(new Section(name, position, course));
                });
                cache.put(key, section);
            }
            jdbc.update("update " + table + " set section_id = ? where " + idColumn + " = ?", section.getId(), row.id());
        }
    }

    private boolean tableExists(String table) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists (select 1 from information_schema.tables where table_schema = current_schema() and table_name = ?)",
                Boolean.class, table));
    }

    private boolean columnExists(String table, String column) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = ? and column_name = ?)",
                Boolean.class, table, column));
    }

    private void dropColumnIfPresent(String table, String column) {
        if (tableExists(table) && columnExists(table, column)) {
            jdbc.execute("alter table " + table + " drop column " + column);
        }
    }

    private record LegacyRow(String id, String courseId, String sectionName) {}
}
