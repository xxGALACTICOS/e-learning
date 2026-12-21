package e_learning.demo.Course;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class PublicCatalogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void courseDetailIsReadableWithoutAuthentication() throws Exception {
        // A missing course should return 404 from the controller, not 401 from Spring Security.
        mockMvc.perform(get("/api/v1/catalog/courses/{id}", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    @Test
    void authoringCourseDetailStillRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/courses/{id}", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
    }
}
