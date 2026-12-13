package e_learning.demo.auth.otp;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

@Component
public class OtpCodeGenerator {

    private static final int CODE_LENGTH = 6;
    private static final String DIGITS = "0123456789";

    private final SecureRandom random = new SecureRandom();

    public String generate() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);

        for (int index = 0; index < CODE_LENGTH; index++) {
            int digitIndex = random.nextInt(DIGITS.length());
            code.append(DIGITS.charAt(digitIndex));
        }

        return code.toString();
    }
}
