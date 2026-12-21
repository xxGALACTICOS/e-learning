package e_learning.demo.config;

import java.net.URI;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.AwsSessionCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

@Configuration
@EnableConfigurationProperties(AwsProperties.class)
public class S3Config {

    @Bean
    public S3Client s3Client(AwsProperties awsProperties) {
        var builder = S3Client.builder()
                .region(Region.of(awsProperties.region()))
                .credentialsProvider(credentialsProvider(awsProperties));

        configureEndpoint(builder, awsProperties);
        return builder.build();
    }

    @Bean
    public S3Presigner s3Presigner(AwsProperties awsProperties) {
        var builder = S3Presigner.builder()
                .region(Region.of(awsProperties.region()))
                .credentialsProvider(credentialsProvider(awsProperties));

        configureEndpoint(builder, awsProperties);
        return builder.build();
    }

    private AwsCredentialsProvider credentialsProvider(AwsProperties awsProperties) {
        String accessKeyId = awsProperties.accessKeyId();
        String secretAccessKey = awsProperties.secretAccessKey();

        if (StringUtils.hasText(accessKeyId) && StringUtils.hasText(secretAccessKey)) {
            if (StringUtils.hasText(awsProperties.sessionToken())) {
                return StaticCredentialsProvider.create(AwsSessionCredentials.create(
                        accessKeyId, secretAccessKey, awsProperties.sessionToken()));
            }
            return StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(accessKeyId, secretAccessKey));
        }

        // Keep the AWS default chain for deployments that use IAM roles, Web Identity, or ~/.aws.
        return DefaultCredentialsProvider.create();
    }

    private void configureEndpoint(S3ClientBuilder builder, AwsProperties awsProperties) {
        if (StringUtils.hasText(awsProperties.s3().endpoint())) {
            builder.endpointOverride(URI.create(awsProperties.s3().endpoint()));
            builder.serviceConfiguration(S3Configuration.builder()
                    .pathStyleAccessEnabled(awsProperties.s3().pathStyleAccess())
                    .build());
        }
    }

    private void configureEndpoint(S3Presigner.Builder builder, AwsProperties awsProperties) {
        if (StringUtils.hasText(awsProperties.s3().endpoint())) {
            builder.endpointOverride(URI.create(awsProperties.s3().endpoint()));
            builder.serviceConfiguration(S3Configuration.builder()
                    .pathStyleAccessEnabled(awsProperties.s3().pathStyleAccess())
                    .build());
        }
    }
}
