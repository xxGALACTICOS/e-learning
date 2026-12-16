package e_learning.demo.Upload;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface PendingUploadRepository extends JpaRepository<PendingUpload, String> {

    Optional<PendingUpload> findByObjectKey(String objectKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PendingUpload p where p.objectKey = :objectKey")
    Optional<PendingUpload> findByObjectKeyForUpdate(@Param("objectKey") String objectKey);

    void deleteAllByCourseId(String courseId);
}
