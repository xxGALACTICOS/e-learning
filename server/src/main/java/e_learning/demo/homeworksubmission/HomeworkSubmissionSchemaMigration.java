package e_learning.demo.homeworksubmission;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Aligns the homework_submissions table constraints with the current HomeworkSubmissionStatus enum
 * (SUBMITTED, GRADED) when migrating databases that had an earlier schema revision.
 */
@Component
@Order(25)
@RequiredArgsConstructor
@Slf4j
public class HomeworkSubmissionSchemaMigration implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute(
                    "ALTER TABLE homework_submissions DROP CONSTRAINT IF EXISTS homework_submissions_status_check");
            jdbcTemplate.execute(
                    "ALTER TABLE homework_submissions ADD CONSTRAINT homework_submissions_status_check "
                            + "CHECK (status IN ('SUBMITTED', 'GRADED'))");
        } catch (Exception ex) {
            log.debug("Skipping homework_submissions_status_check migration: {}", ex.getMessage());
        }
    }
}
