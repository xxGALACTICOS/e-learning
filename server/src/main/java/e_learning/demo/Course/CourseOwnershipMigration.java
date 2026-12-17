package e_learning.demo.Course;

import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import e_learning.demo.teacher.TeacherStatus;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures teacher ownership indexing and executes a conservative backfill for legacy unowned courses:
 * - If exactly one APPROVED teacher exists, unowned legacy courses are safely assigned to that teacher.
 * - Otherwise, unowned legacy courses remain unassigned (admin-managed) and are logged explicitly
 *   so an administrator can assign ownership intentionally via PATCH /api/v1/courses/{id}.
 */
@Component
public class CourseOwnershipMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CourseOwnershipMigration.class);

    private final JdbcTemplate jdbc;
    private final TeacherRepository teacherRepository;

    public CourseOwnershipMigration(JdbcTemplate jdbc, TeacherRepository teacherRepository) {
        this.jdbc = jdbc;
        this.teacherRepository = teacherRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        jdbc.execute("create index if not exists idx_courses_teacher_id on courses (teacher_id)");
        jdbc.execute("alter table courses drop constraint if exists courses_subject_check");

        Long unownedCount = jdbc.queryForObject(
                "select count(*) from courses where teacher_id is null", Long.class);
        if (unownedCount == null || unownedCount == 0L) {
            return;
        }

        List<Teacher> approvedTeachers = teacherRepository.findAllByStatus(TeacherStatus.APPROVED);
        if (approvedTeachers.size() == 1) {
            Long soleTeacherId = approvedTeachers.get(0).getId();
            int updated = jdbc.update(
                    "update courses set teacher_id = ? where teacher_id is null", soleTeacherId);
            log.info("Backfilled teacher_id={} on {} legacy unowned course(s).", soleTeacherId, updated);
        } else {
            log.warn(
                    "{} legacy course(s) have no owning teacher (found {} approved teachers). "
                            + "Leaving teacher_id null for explicit admin assignment.",
                    unownedCount,
                    approvedTeachers.size());
        }
    }
}
