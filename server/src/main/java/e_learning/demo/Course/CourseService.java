package e_learning.demo.Course;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.dtos.CreateCourseRequest;
import e_learning.demo.Course.dtos.UpdateCourseRequest;
import e_learning.demo.Course.dtos.CourseLessonsResponse;
import e_learning.demo.Course.dtos.MaterialResponse;
import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.Types.Attachment.AttachmentRepository;
import e_learning.demo.Lesson.Types.Homework.HomeworkRepository;
import e_learning.demo.Lesson.Types.Tutorial.TutorialRepository;
import e_learning.demo.Lesson.dtos.LessonDetailResponse;
import e_learning.demo.constants.GradeEnum;
import jakarta.persistence.EntityNotFoundException;

import java.util.ArrayList;
import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final LessonRepository lessonRepository;
    private final LessonService lessonService;
    private final TutorialRepository tutorialRepository;
    private final AttachmentRepository attachmentRepository;
    private final HomeworkRepository homeworkRepository;

    public CourseService(
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            LessonRepository lessonRepository,
            LessonService lessonService,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            HomeworkRepository homeworkRepository) {
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.lessonRepository = lessonRepository;
        this.lessonService = lessonService;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.homeworkRepository = homeworkRepository;
    }

    public Course createCourse(CreateCourseRequest request) {
        Course course = new Course(
                request.name(),
                request.description(),
                request.grade(),
                request.price(),
                request.coverImage(),
                request.subject());
        return this.courseRepository.save(course);
    }

    public Course getCourseById(String id) {
        return this.courseRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + id));
    }

    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (grade != null) {
            return this.courseRepository.findByGrade(grade, pageable);
        }
        return this.courseRepository.findAll(pageable);
    }

    @Transactional
    public Course updateCourse(String id, UpdateCourseRequest request) {
        Course course = getCourseById(id);

        if (request.name() != null) {
            if (!StringUtils.hasText(request.name())) {
                throw new IllegalArgumentException("name must not be blank");
            }
            course.setName(request.name().trim());
        }
        if (request.description() != null) {
            if (!StringUtils.hasText(request.description())) {
                throw new IllegalArgumentException("description must not be blank");
            }
            course.setDescription(request.description().trim());
        }
        if (request.grade() != null) {
            course.setGrade(request.grade());
        }
        if (request.price() != null) {
            if (request.price() < 0) {
                throw new IllegalArgumentException("price must be >= 0");
            }
            course.setPrice(request.price());
        }
        if (request.coverImage() != null) {
            course.setCoverImage(request.coverImage());
        }
        if (request.subject() != null) {
            course.setSubject(request.subject().trim());
        }

        return this.courseRepository.save(course);
    }

    public void deleteCourse(String id) {
        if (!this.courseRepository.existsById(id)) {
            throw new EntityNotFoundException("Course not found: " + id);
        }
        this.courseRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public CourseLessonsResponse getCourseWithLessons(String courseId) {
        Course course = getCourseById(courseId);
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<LessonDetailResponse> details = lessons.stream()
                .map(l -> this.lessonService.getLessonDetails(courseId, l.getId()))
                .toList();
        return CourseLessonsResponse.from(course, sectionRepository.findByCourse_IdOrderByPositionAsc(courseId), details);
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> getCourseMaterials(String courseId) {
        getCourseById(courseId);
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<MaterialResponse> materials = new ArrayList<>();
        for (Lesson lesson : lessons) {
            String materialId = lesson.getMaterialId();
            if (materialId == null || materialId.isBlank()) continue;
            MaterialResponse resolved = resolveMaterialResponse(materialId, lesson, courseId);
            materials.add(resolved);
        }
        return materials;
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> getAllMaterials() {
        List<Lesson> lessons = this.lessonRepository.findAll();
        List<MaterialResponse> materials = new ArrayList<>();
        for (Lesson lesson : lessons) {
            String materialId = lesson.getMaterialId();
            if (materialId == null || materialId.isBlank()) continue;
            String courseId = lesson.getCourseId() != null ? lesson.getCourseId()
                    : (lesson.getCourse() != null ? lesson.getCourse().getId() : null);
            materials.add(resolveMaterialResponse(materialId, lesson, courseId));
        }
        return materials;
    }

    private MaterialResponse resolveMaterialResponse(String materialId, Lesson lesson, String courseId) {
        return switch (lesson.getType()) {
            case TUTORIAL -> this.tutorialRepository.findById(materialId)
                    .map(t -> new MaterialResponse(fileNameFromKey(t.getObjectKey()), materialId, t.getObjectKey(), lesson.getType(), lesson.getId(), courseId))
                    .orElse(new MaterialResponse(lesson.getName(), materialId, null, lesson.getType(), lesson.getId(), courseId));
            case ATTACHMENT -> this.attachmentRepository.findById(materialId)
                    .map(a -> new MaterialResponse(fileNameFromKey(a.getObjectKey()), materialId, a.getObjectKey(), lesson.getType(), lesson.getId(), courseId))
                    .orElse(new MaterialResponse(lesson.getName(), materialId, null, lesson.getType(), lesson.getId(), courseId));
            case HOMEWORK -> this.homeworkRepository.findById(materialId)
                    .map(h -> new MaterialResponse(fileNameFromKey(h.getObjectKey()), materialId, h.getObjectKey(), lesson.getType(), lesson.getId(), courseId))
                    .orElse(new MaterialResponse(lesson.getName(), materialId, null, lesson.getType(), lesson.getId(), courseId));
            case QUIZ -> new MaterialResponse(lesson.getName(), materialId, null, lesson.getType(), lesson.getId(), courseId);
        };
    }

    private String fileNameFromKey(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) return null;
        int idx = objectKey.lastIndexOf('/');
        return idx >= 0 ? objectKey.substring(idx + 1) : objectKey;
    }
}
