package e_learning.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import e_learning.demo.auth.otp.OtpCodeGenerator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class DemoApplicationTests {

    @Autowired
    private OtpCodeGenerator codeGenerator;

    @Test
    void contextLoads() {
    }

    @Test
    void generatedOtpContainsSixDigits() {
        String code = codeGenerator.generate();

        assertEquals(6, code.length());
        assertTrue(code.matches("[0-9]{6}"));
    }
}
