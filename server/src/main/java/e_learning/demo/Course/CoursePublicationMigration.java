package e_learning.demo.Course;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures the persisted course publication lifecycle column (`status`) has sensible defaults:
 * - Legacy rows created before publication statuses existed are backfilled to PUBLISHED so existing
 *   catalog items remain visible.
 * - Newly created courses default to DRAFT.
 */
@Component
@Order(15)
public class CoursePublicationMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CoursePublicationMigration.class);

    private final JdbcTemplate jdbc;

    public CoursePublicationMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int backfilled = jdbc.update("update courses set status = 'PUBLISHED' where status is null");
        if (backfilled > 0) {
            log.info("Backfilled status=PUBLISHED on {} legacy course(s).", backfilled);
        }
        jdbc.execute("alter table courses alter column status set default 'DRAFT'");
        jdbc.execute("alter table courses alter column status set not null");
        jdbc.execute("create index if not exists idx_courses_status on courses (status)");
    }
}
