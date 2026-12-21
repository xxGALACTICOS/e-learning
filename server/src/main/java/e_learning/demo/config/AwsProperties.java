package e_learning.demo.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aws")
public record AwsProperties(
        String region,
        String accessKeyId,
        String secretAccessKey,
        String sessionToken,
        S3 s3) {

    public record S3(
            String bucket,
            String endpoint,
            boolean pathStyleAccess,
            int presignedUrlExpiryMinutes,
            String publicBaseUrl) {
    }
}
