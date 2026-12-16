package e_learning.demo.Lesson.Types.Tutorial;


import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tutorials")
public class Tutorial {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String url;

    @Column(name = "object_key")
    private String objectKey;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "content_type")
    private String contentType;

    Tutorial() {
    }

    public Tutorial(String objectKey, String url, Long sizeBytes, String contentType) {
        this.objectKey = objectKey;
        this.url = url;
        this.sizeBytes = sizeBytes;
        this.contentType = contentType;
    }

    public String getId() {
        return id;
    }

    public String getObjectKey() {
        return objectKey;
    }

    public String getUrl() {
        return url;
    }

    public Long getSizeBytes() {
        return sizeBytes;
    }

    public String getContentType() {
        return contentType;
    }
}