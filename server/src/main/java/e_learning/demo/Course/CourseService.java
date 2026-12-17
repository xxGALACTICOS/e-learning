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
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.constants.GradeEnum;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.user.Role;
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
    private final CourseAuthorizationService courseAuthorizationService;
    private final EnrollmentService enrollmentService;

    public CourseService(
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            LessonRepository lessonRepository,
            LessonService lessonService,
            TutorialRepository tutorialRepository,
            AttachmentRepository attachmentRepository,
            HomeworkRepository homeworkRepository,
            CourseAuthorizationService courseAuthorizationService,
            EnrollmentService enrollmentService) {
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.lessonRepository = lessonRepository;
        this.lessonService = lessonService;
        this.tutorialRepository = tutorialRepository;
        this.attachmentRepository = attachmentRepository;
        this.homeworkRepository = homeworkRepository;
        this.courseAuthorizationService = courseAuthorizationService;
        this.enrollmentService = enrollmentService;
    }

    @Transactional
    public Course createCourse(CreateCourseRequest request, AuthenticatedUser actor) {
        Teacher owner = this.courseAuthorizationService.resolveOwnerForCreate(actor, request.teacherId());
        Course course = new Course(
                request.name(),
                request.description(),
                request.grade(),
                request.price(),
                request.coverImage(),
                request.subject());
        course.setTeacher(owner);
        course.setStatus(CourseStatus.DRAFT);
        return this.courseRepository.saveAndFlush(course);
    }

    public Course getCourseById(String id) {
        return this.courseRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Course not found: " + id));
    }

    /** Public catalog listing (read-only): strictly returns PUBLISHED courses only. */
    @Transactional(readOnly = true)
    public Page<Course> getPublicCourses(GradeEnum grade, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (grade != null) {
            return this.courseRepository.findByGradeAndStatus(grade, CourseStatus.PUBLISHED, pageable);
        }
        return this.courseRepository.findByStatus(CourseStatus.PUBLISHED, pageable);
    }

    /** Internal/admin listing across all publication statuses. */
    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, CourseStatus status, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (grade != null && status != null) {
            return this.courseRepository.findByGradeAndStatus(grade, status, pageable);
        }
        if (grade != null) {
            return this.courseRepository.findByGrade(grade, pageable);
        }
        if (status != null) {
            return this.courseRepository.findByStatus(status, pageable);
        }
        return this.courseRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public Page<Course> getAllCourses(GradeEnum grade, int page, int size) {
        return getAllCourses(grade, null, page, size);
    }

    /** Authoring listing: ADMIN sees all courses; TEACHER sees only courses they own (all statuses). */
    @Transactional(readOnly = true)
    public Page<Course> getCoursesForActor(
            GradeEnum grade, CourseStatus status, int page, int size, AuthenticatedUser actor) {
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        if (actor.role() == Role.ADMIN) {
            return getAllCourses(grade, status, page, size);
        }
        Teacher teacher = this.courseAuthorizationService.resolveApprovedTeacher(actor.id());
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        if (grade != null && status != null) {
            return this.courseRepository.findByTeacher_IdAndGradeAndStatus(teacher.getId(), grade, status, pageable);
        }
        if (grade != null) {
            return this.courseRepository.findByTeacher_IdAndGrade(teacher.getId(), grade, pageable);
        }
        if (status != null) {
            return this.courseRepository.findByTeacher_IdAndStatus(teacher.getId(), status, pageable);
        }
        return this.courseRepository.findByTeacher_Id(teacher.getId(), pageable);
    }

    @Transactional
    public Course updateCourseStatus(String id, CourseStatus status, AuthenticatedUser actor) {
        if (status == null) {
            throw new IllegalArgumentException("status is required");
        }
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, id);
        course.setStatus(status);
        return this.courseRepository.saveAndFlush(course);
    }

    @Transactional
    public Course updateCourse(String id, UpdateCourseRequest request, AuthenticatedUser actor) {
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, id);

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
        if (request.teacherId() != null && actor.role() == Role.ADMIN) {
            course.setTeacher(this.courseAuthorizationService.resolveOwnerForAdminReassign(request.teacherId()));
        }
        if (request.status() != null) {
            course.setStatus(request.status());
        }

        return this.courseRepository.saveAndFlush(course);
    }

    @Transactional
    public void deleteCourse(String id, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, id);
        this.courseRepository.deleteById(id);
    }

    /**
     * Public catalog detail:
     * - PUBLISHED courses are visible to everyone.
     * - ARCHIVED courses remain visible only to students already enrolled in them (so existing
     *   learners retain access to purchased material).
     * - DRAFT courses are never returned from the public catalog.
     */
    @Transactional(readOnly = true)
    public CourseLessonsResponse getPublicCourseWithLessons(String courseId, String studentPhoneOrNull) {
        Course course = getCourseById(courseId);
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return buildPublicCourseLessonsResponse(course);
        }
        if (course.getStatus() == CourseStatus.ARCHIVED
                && StringUtils.hasText(studentPhoneOrNull)
                && enrollmentService.isEnrolled(studentPhoneOrNull, courseId)) {
            return buildPublicCourseLessonsResponse(course);
        }
        throw new EntityNotFoundException("Course not found: " + courseId);
    }

    /** Authoring detail: enforces teacher ownership or admin role. */
    @Transactional(readOnly = true)
    public CourseLessonsResponse getCourseWithLessonsForActor(String courseId, AuthenticatedUser actor) {
        Course course = this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        return buildCourseLessonsResponse(course);
    }

    private CourseLessonsResponse buildPublicCourseLessonsResponse(Course course) {
        String courseId = course.getId();
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<LessonDetailResponse> details = lessons.stream()
                .map(l -> this.lessonService.getSafeLessonDetails(courseId, l.getId()))
                .toList();
        return CourseLessonsResponse.from(course, sectionRepository.findByCourse_IdOrderByPositionAsc(courseId), details);
    }

    private CourseLessonsResponse buildCourseLessonsResponse(Course course) {
        String courseId = course.getId();
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<LessonDetailResponse> details = lessons.stream()
                .map(l -> this.lessonService.getLessonDetails(courseId, l.getId()))
                .toList();
        return CourseLessonsResponse.from(course, sectionRepository.findByCourse_IdOrderByPositionAsc(courseId), details);
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> getCourseMaterials(String courseId, AuthenticatedUser actor) {
        this.courseAuthorizationService.requireCanManageCourse(actor, courseId);
        List<Lesson> lessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(courseId);
        List<MaterialResponse> materials = new ArrayList<>();
        for (Lesson lesson : lessons) {
            String materialId = lesson.getMaterialId();
            if (materialId == null || materialId.isBlank()) continue;
            materials.add(resolveMaterialResponse(materialId, lesson, courseId));
        }
        return materials;
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> getAllMaterials(AuthenticatedUser actor) {
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);
        List<Lesson> lessons;
        if (actor.role() == Role.ADMIN) {
            lessons = this.lessonRepository.findAll();
        } else {
            Teacher teacher = this.courseAuthorizationService.resolveApprovedTeacher(actor.id());
            List<Course> ownedCourses = this.courseRepository.findAllByTeacher_Id(teacher.getId());
            lessons = new ArrayList<>();
            for (Course course : ownedCourses) {
                lessons.addAll(this.lessonRepository.findByCourseIdOrderByPositionAsc(course.getId()));
            }
        }
        List<MaterialResponse> materials = new ArrayList<>();
        for (Lesson lesson : lessons) {
            String materialId = lesson.getMaterialId();
            if (materialId == null || materialId.isBlank()) continue;
            String courseId = lesson.getCourseId();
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
