package e_learning.demo.config;

import java.net.URI;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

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
                .region(Region.of(awsProperties.region()));

        configureEndpoint(builder, awsProperties);
        return builder.build();
    }

    @Bean
    public S3Presigner s3Presigner(AwsProperties awsProperties) {
        var builder = S3Presigner.builder()
                .region(Region.of(awsProperties.region()));

        configureEndpoint(builder, awsProperties);
        return builder.build();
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
