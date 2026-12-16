package e_learning.demo.homework;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HomeworkSubmissionRepository extends JpaRepository<HomeworkSubmission, Long> {
    Optional<HomeworkSubmission> findByStudent_IdAndLesson_Id(Long studentId, String lessonId);

    List<HomeworkSubmission> findAllByStudent_Id(Long studentId);

    List<HomeworkSubmission> findAllByLesson_Course_IdOrderBySubmittedAtDesc(String courseId);

    List<HomeworkSubmission> findAllByOrderBySubmittedAtDesc();

    long countByStatus(HomeworkSubmissionStatus status);

    void deleteAllByLesson_Id(String lessonId);

    void deleteAllByLesson_Course_Id(String courseId);
}
