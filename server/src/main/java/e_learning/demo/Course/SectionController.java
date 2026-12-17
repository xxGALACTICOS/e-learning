package e_learning.demo.Course;

import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import e_learning.demo.Course.sections.dto.CreateSectionRequest;
import e_learning.demo.Course.sections.dto.SectionResponse;
import e_learning.demo.Course.sections.dto.UpdateSectionRequest;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.auth.CurrentUser;
import e_learning.demo.user.Role;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/sections")
public class SectionController {
    private final SectionService sectionService;

    public SectionController(SectionService sectionService) {
        this.sectionService = sectionService;
    }

    @GetMapping
    public ResponseEntity<List<SectionResponse>> list(@PathVariable String courseId,
            @CurrentUser AuthenticatedUser user) {
        user.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(sectionService.list(courseId, user).stream().map(SectionResponse::from).toList());
    }

    @GetMapping("/{sectionId}")
    public ResponseEntity<SectionResponse> get(@PathVariable String courseId, @PathVariable String sectionId,
            @CurrentUser AuthenticatedUser user) {
        user.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(SectionResponse.from(sectionService.get(courseId, sectionId, user)));
    }

    @PostMapping
    public ResponseEntity<SectionResponse> create(@PathVariable String courseId,
            @CurrentUser AuthenticatedUser user, @Valid @RequestBody CreateSectionRequest request) {
        user.requireAnyRole(Role.ADMIN, Role.TEACHER);
        Section section = sectionService.create(courseId, request, user);
        return ResponseEntity.created(URI.create("/api/v1/courses/" + courseId + "/sections/" + section.getId()))
                .body(SectionResponse.from(section));
    }

    @PatchMapping("/{sectionId}")
    public ResponseEntity<SectionResponse> update(@PathVariable String courseId, @PathVariable String sectionId,
            @CurrentUser AuthenticatedUser user, @Valid @RequestBody UpdateSectionRequest request) {
        user.requireAnyRole(Role.ADMIN, Role.TEACHER);
        return ResponseEntity.ok(SectionResponse.from(sectionService.update(courseId, sectionId, request, user)));
    }

    @DeleteMapping("/{sectionId}")
    public ResponseEntity<Void> delete(@PathVariable String courseId, @PathVariable String sectionId,
            @CurrentUser AuthenticatedUser user) {
        user.requireAnyRole(Role.ADMIN, Role.TEACHER);
        sectionService.delete(courseId, sectionId, user);
        return ResponseEntity.noContent().build();
    }
}
