package e_learning.demo.Lesson;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Course.CourseStatus;
import e_learning.demo.Course.Section;
import e_learning.demo.Course.SectionRepository;
import e_learning.demo.Lesson.Types.Tutorial.Tutorial;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.auth.JwtService;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentRepository;
import e_learning.demo.user.Role;
import e_learning.demo.user.UserAccount;
import e_learning.demo.user.UserAccountRepository;
import jakarta.servlet.http.Cookie;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.http.AbortableInputStream;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProtectedMaterialStreamIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UserAccountRepository userAccountRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private SectionRepository sectionRepository;
    @Autowired private TutorialRepository tutorialRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;

    @MockitoBean private S3Client s3Client;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Cookie student1Cookie;
    private Cookie student2Cookie;
    private Course course;
    private Lesson videoLesson;
    private byte[] fakeVideoBytes;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 6);
        String phone1 = "0154" + String.format("%07d", Math.abs(suffix.hashCode()) % 10_000_000);
        String phone2 = "0155" + String.format("%07d", Math.abs((suffix + "b").hashCode()) % 10_000_000);

        UserAccount user1 = new UserAccount();
        user1.setFirstName("Sara");
        user1.setLastName("Ali");
        user1.setPhone(phone1);
        user1.setPassword("hashed-pw");
        user1.setRole(Role.STUDENT);
        user1 = userAccountRepository.saveAndFlush(user1);
        Student student1 = new Student();
        student1.setYear(GradeEnum.SEC_3);
        student1.setUserAccount(user1);
        student1 = studentRepository.saveAndFlush(student1);
        student1Cookie = new Cookie("access_token", jwtService.generateToken(user1.getId()));

        UserAccount user2 = new UserAccount();
        user2.setFirstName("Omar");
        user2.setLastName("Nabil");
        user2.setPhone(phone2);
        user2.setPassword("hashed-pw");
        user2.setRole(Role.STUDENT);
        user2 = userAccountRepository.saveAndFlush(user2);
        Student student2 = new Student();
        student2.setYear(GradeEnum.SEC_3);
        student2.setUserAccount(user2);
        student2 = studentRepository.saveAndFlush(student2);
        student2Cookie = new Cookie("access_token", jwtService.generateToken(user2.getId()));

        course = new Course("Protected Video Course " + suffix, "Description", GradeEnum.SEC_3, 300, null, "Physics");
        course.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.saveAndFlush(course);

        Section section = sectionRepository.saveAndFlush(new Section("Unit 1", 1, course));

        fakeVideoBytes = "FAKE-MP4-PROTECTED-STREAM-PAYLOAD-0123456789".getBytes(StandardCharsets.UTF_8);
        Tutorial tutorial = tutorialRepository.saveAndFlush(new Tutorial(
                "courses/" + course.getId() + "/tutorials/secret-lecture.mp4",
                "https://bucket.s3.amazonaws.com/courses/" + course.getId() + "/tutorials/secret-lecture.mp4",
                (long) fakeVideoBytes.length,
                "video/mp4"));

        videoLesson = lessonRepository.saveAndFlush(new Lesson(
                "Protected Lecture 1", "Covers dynamics", LessonType.TUTORIAL,
                section, 1, tutorial.getId(), course));

        // Enroll both students to prove even another enrolled student cannot reuse student1's stream token.
        Enrollment enrollment1 = new Enrollment();
        enrollment1.setStudent(student1);
        enrollment1.setCourse(course);
        enrollmentRepository.saveAndFlush(enrollment1);

        Enrollment enrollment2 = new Enrollment();
        enrollment2.setStudent(student2);
        enrollment2.setCourse(course);
        enrollmentRepository.saveAndFlush(enrollment2);

        when(s3Client.getObject(any(GetObjectRequest.class))).thenAnswer(invocation -> {
            GetObjectRequest req = invocation.getArgument(0);
            int start = 0;
            int end = fakeVideoBytes.length - 1;
            if (req.range() != null && req.range().startsWith("bytes=")) {
                String[] parts = req.range().substring(6).split("-");
                start = Integer.parseInt(parts[0]);
                end = parts.length > 1 && !parts[1].isEmpty()
                        ? Math.min(Integer.parseInt(parts[1]), fakeVideoBytes.length - 1)
                        : fakeVideoBytes.length - 1;
            }
            int len = (end - start) + 1;
            byte[] slice = new byte[len];
            System.arraycopy(fakeVideoBytes, start, slice, 0, len);
            return new ResponseInputStream<>(
                    GetObjectResponse.builder().contentLength((long) len).contentType("video/mp4").build(),
                    AbortableInputStream.create(new ByteArrayInputStream(slice)));
        });
    }

    @Test
    void publicCatalogRedactsRawMaterialUrlsAndObjectKeys() throws Exception {
        mockMvc.perform(get("/api/v1/catalog/courses/{id}", course.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessons[0].id").value(videoLesson.getId()))
                .andExpect(jsonPath("$.lessons[0].url").doesNotExist())
                .andExpect(jsonPath("$.lessons[0].objectKey").doesNotExist());
    }

    @Test
    void watchReturnsUserBoundStreamUrlAndBlocksSharingAndNewTabAccess() throws Exception {
        // 1. Enrolled student requests watch URL: receives same-origin /stream?st=... (never raw S3 presigned URL)
        MvcResult watchResult = mockMvc.perform(
                        get("/api/v1/courses/{c}/lessons/{l}/watch", course.getId(), videoLesson.getId())
                                .cookie(student1Cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.objectKey").doesNotExist())
                .andReturn();

        JsonNode watchJson = objectMapper.readTree(watchResult.getResponse().getContentAsString());
        String streamUrl = watchJson.get("url").asText();
        assertThat(streamUrl)
                .startsWith("/api/v1/courses/" + course.getId() + "/lessons/" + videoLesson.getId() + "/stream?st=")
                .doesNotContain("amazonaws.com")
                .doesNotContain("X-Amz-Signature");

        // 2. Unauthenticated friend opening copied stream URL -> 401 Unauthorized
        mockMvc.perform(get(streamUrl))
                .andExpect(status().isUnauthorized());

        // 3. Another logged-in & enrolled student reusing student1's copied stream URL -> 403 Forbidden
        mockMvc.perform(get(streamUrl)
                        .cookie(student2Cookie)
                        .header("Sec-Fetch-Site", "same-origin")
                        .header("Sec-Fetch-Mode", "no-cors")
                        .header("Sec-Fetch-Dest", "video"))
                .andExpect(status().isForbidden());

        // 4. Student1 pasting the stream URL directly into a new browser tab -> 403 Forbidden
        mockMvc.perform(get(streamUrl)
                        .cookie(student1Cookie)
                        .header("Sec-Fetch-Site", "none")
                        .header("Sec-Fetch-Mode", "navigate")
                        .header("Sec-Fetch-Dest", "document"))
                .andExpect(status().isForbidden());

        // 5. Cross-site embed attempt -> 403 Forbidden
        mockMvc.perform(get(streamUrl)
                        .cookie(student1Cookie)
                        .header("Sec-Fetch-Site", "cross-site")
                        .header("Sec-Fetch-Dest", "video"))
                .andExpect(status().isForbidden());

        // 6. Missing stream token -> 403 Forbidden
        mockMvc.perform(get("/api/v1/courses/{c}/lessons/{l}/stream", course.getId(), videoLesson.getId())
                        .cookie(student1Cookie)
                        .header("Sec-Fetch-Site", "same-origin")
                        .header("Sec-Fetch-Dest", "video"))
                .andExpect(status().isForbidden());

        // 7. Legitimate in-player <video> range request by Student1 -> 206 Partial Content with no-store headers
        MvcResult streamResult = mockMvc.perform(get(streamUrl)
                        .cookie(student1Cookie)
                        .header("Sec-Fetch-Site", "same-origin")
                        .header("Sec-Fetch-Mode", "no-cors")
                        .header("Sec-Fetch-Dest", "video")
                        .header(HttpHeaders.RANGE, "bytes=0-15"))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "inline"))
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes 0-15/" + fakeVideoBytes.length))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("no-store")))
                .andReturn();

        byte[] streamedBytes = streamResult.getResponse().getContentAsByteArray();
        assertThat(streamedBytes).isEqualTo(
                "FAKE-MP4-PROTECT".getBytes(StandardCharsets.UTF_8));
    }
}
