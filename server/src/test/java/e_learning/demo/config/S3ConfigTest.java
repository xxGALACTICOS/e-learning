package e_learning.demo.config;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URL;
import java.time.Duration;

import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

class S3ConfigTest {

    @Test
    void presignerUsesConfiguredStaticCredentialsInsteadOfDefaultProviderChain() {
        AwsProperties properties = new AwsProperties(
                "us-east-1",
                "test-access-key",
                "test-secret-key",
                null,
                new AwsProperties.S3("test-bucket", null, false, 15, null));

        try (S3Presigner presigner = new S3Config().s3Presigner(properties)) {
            URL url = presigner.presignPutObject(builder -> builder
                    .signatureDuration(Duration.ofMinutes(15))
                    .putObjectRequest(PutObjectRequest.builder()
                            .bucket("test-bucket")
                            .key("courses/course-1/sample.mp4")
                            .contentType("video/mp4")
                            .build()))
                    .url();

            String signedUrl = url.toString();
            assertTrue(signedUrl.contains("X-Amz-Credential"));
            assertTrue(signedUrl.contains("test-access-key"));
        }
    }
}
