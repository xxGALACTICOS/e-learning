package e_learning.demo.Course;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import e_learning.demo.Course.sections.dto.CreateSectionRequest;
import e_learning.demo.Course.sections.dto.UpdateSectionRequest;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.Lesson.LessonRepository;
import jakarta.persistence.EntityNotFoundException;

@Service
public class SectionService {
    private final SectionRepository sectionRepository;
    private final LessonRepository lessonRepository;
    private final CourseAuthorizationService courseAuthorizationService;

    public SectionService(
            SectionRepository sectionRepository,
            LessonRepository lessonRepository,
            CourseAuthorizationService courseAuthorizationService) {
        this.sectionRepository = sectionRepository;
        this.lessonRepository = lessonRepository;
        this.courseAuthorizationService = courseAuthorizationService;
    }

    @Transactional(readOnly = true)
    public List<Section> list(String courseId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        return sectionRepository.findByCourse_IdOrderByPositionAsc(courseId);
    }

    @Transactional(readOnly = true)
    public Section get(String courseId, String sectionId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        return sectionRepository.findByIdAndCourse_Id(sectionId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Section not found: " + sectionId));
    }

    @Transactional
    public Section create(String courseId, CreateSectionRequest request, AuthenticatedUser actor) {
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        String name = request.name().trim();
        if (sectionRepository.existsByCourse_IdAndNameIgnoreCase(courseId, name)) {
            throw new BadRequestException("A section with this name already exists in the course");
        }
        return sectionRepository.save(new Section(name, request.position(), course));
    }

    @Transactional
    public Section update(String courseId, String sectionId, UpdateSectionRequest request, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Section section = sectionRepository.findByIdAndCourse_Id(sectionId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Section not found: " + sectionId));
        if (request.name() != null) {
            if (!StringUtils.hasText(request.name())) throw new BadRequestException("Section name must not be blank");
            String name = request.name().trim();
            if (!name.equalsIgnoreCase(section.getName()) && sectionRepository.existsByCourse_IdAndNameIgnoreCase(courseId, name)) {
                throw new BadRequestException("A section with this name already exists in the course");
            }
            section.setName(name);
        }
        if (request.position() != null) section.setPosition(request.position());
        return sectionRepository.save(section);
    }

    @Transactional
    public void delete(String courseId, String sectionId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        Section section = sectionRepository.findByIdAndCourse_Id(sectionId, courseId)
                .orElseThrow(() -> new EntityNotFoundException("Section not found: " + sectionId));
        if (sectionHasLessons(sectionId)) throw new BadRequestException("Move or delete the section's lessons before deleting it");
        sectionRepository.delete(section);
    }

    private boolean sectionHasLessons(String sectionId) {
        return lessonRepository.existsBySection_Id(sectionId);
    }
}
