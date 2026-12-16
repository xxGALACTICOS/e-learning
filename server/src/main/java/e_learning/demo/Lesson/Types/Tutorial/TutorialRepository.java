package e_learning.demo.Lesson.Types.Tutorial;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TutorialRepository extends JpaRepository<Tutorial, String> {
    Optional<Tutorial> findByObjectKey(String objectKey);
}
