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
import e_learning.demo.common.BadRequestException;
import e_learning.demo.common.ConflictException;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.TeacherRepository;
import jakarta.persistence.EntityNotFoundException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final LessonService lessonService;
    private final TutorialRepository tutorialRepository;
    private final AttachmentRepository attachmentRepository;
    private final HomeworkRepository homeworkRepository;
    private final TeacherRepository teacherRepository;

    public CourseService(
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            LessonService lessonService,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            HomeworkRepository homeworkRepository,
            TeacherRepository teacherRepository) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.lessonService = lessonService;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.homeworkRepository = homeworkRepository;
        this.teacherRepository = teacherRepository;
    }

    public Course createCourse(CreateCourseRequest request) {
        return createCourse(request, null);
    }

    public Course createCourse(CreateCourseRequest request, Long teacherId) {
        String name = request.name() != null ? request.name().trim() : null;
        String description = request.description() != null ? request.description().trim() : null;
        if (!StringUtils.hasText(name)) {
            throw new BadRequestException("name must not be blank");
        }
        if (!StringUtils.hasText(description)) {
            throw new BadRequestException("description must not be blank");
        }
        if (request.grade() == null) {
            throw new BadRequestException("grade is required");
        }
        if (request.price() == null || request.price() < 0) {
            throw new BadRequestException("price must be >= 0");
        }
        // Course titles are unique within an owner's catalog, not globally across the platform.
        // This allows different instructors to teach the same subject/grade independently.
        if (this.courseRepository.existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNull(
                name, request.grade(), teacherId)) {
            throw new ConflictException(
                    "You already have a course named \"" + name + "\" for this grade.");
        }
        Course course = new Course(
                name,
                description,
                request.grade(),
                request.price(),
                request.coverImage());
        if (request.subject() != null) {
            course.setSubject(request.subject());
        }
        if (request.status() != null) {
            course.setStatus(request.status());
        }
        if (request.code() != null && !request.code().isBlank()) {
            course.setCode(request.code().trim());
        }
        course.setTeacherId(teacherId);
        return this.courseRepository.save(course);
    }

    public Course getCourseById(String id) {
        return this.courseRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + id));
    }

    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, int page, int size) {
        return getAllCourses(grade, null, page, size);
    }

    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, Long teacherId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (teacherId != null) {
            Page<Course> owned = grade != null
                    ? this.courseRepository.findByTeacherIdAndGradeAndDeletedAtIsNull(teacherId, grade, pageable)
                    : this.courseRepository.findByTeacherIdAndDeletedAtIsNull(teacherId, pageable);
            if (owned.hasContent()) {
                return owned;
            }
            // Legacy courses created before ownership tracking remain visible to instructors.
            return grade != null
                    ? this.courseRepository.findByGradeAndDeletedAtIsNull(grade, pageable)
                    : this.courseRepository.findByDeletedAtIsNull(pageable);
        }
        if (grade != null) {
            return this.courseRepository.findByGradeAndDeletedAtIsNull(grade, pageable);
        }
        return this.courseRepository.findByDeletedAtIsNull(pageable);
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
            course.setSubject(request.subject());
        }
        if (request.status() != null) {
            course.setStatus(request.status());
        }
        if (request.code() != null) {
            course.setCode(request.code().isBlank() ? null : request.code().trim());
        }

        if (this.courseRepository.existsByNameIgnoreCaseAndGradeAndTeacherIdAndDeletedAtIsNullAndIdNot(
                course.getName(), course.getGrade(), course.getTeacherId(), course.getId())) {
            throw new ConflictException(
                    "You already have a course named \"" + course.getName() + "\" for this grade.");
        }

        return this.courseRepository.save(course);
    }

    /**
     * Soft-deletes a course so it disappears from every catalog/lookup while keeping its
     * lessons, enrollments, progress, and submissions intact for history.
     */
    @Transactional
    public void deleteCourse(String id) {
        Course course = getCourseById(id);
        course.setDeletedAt(LocalDateTime.now());
        this.courseRepository.save(course);
    }

    @Transactional(readOnly = true)
    public CourseLessonsResponse getCourseWithLessons(String courseId) {
        Course course = getCourseById(courseId);
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<LessonDetailResponse> details = lessons.stream()
                .map(l -> this.lessonService.getLessonDetails(courseId, l.getId()))
                .toList();
        return CourseLessonsResponse.from(course, details, instructorName(course.getTeacherId()));
    }

    public String instructorName(Long teacherId) {
        if (teacherId == null) {
            return null;
        }
        return this.teacherRepository.findById(teacherId)
                .map(Teacher::getUserAccount)
                .map(user -> ((user.getFirstName() != null ? user.getFirstName() : "") + " "
                        + (user.getLastName() != null ? user.getLastName() : "")).trim())
                .filter(name -> !name.isBlank())
                .orElse(null);
    }

    public CourseRepository getCourseRepository() {
        return this.courseRepository;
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
            if (lesson.getCourse() == null || lesson.getCourse().isDeleted()) continue;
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
