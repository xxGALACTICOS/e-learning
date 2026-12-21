package e_learning.demo.teacher.analytics;

import e_learning.demo.Course.Course;
import e_learning.demo.Course.CourseAuthorizationService;
import e_learning.demo.Course.CourseRepository;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.Types.Quiz.QuizResult;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.auth.AuthenticatedUser;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.homeworksubmission.HomeworkSubmission;
import e_learning.demo.homeworksubmission.HomeworkSubmissionRepository;
import e_learning.demo.homeworksubmission.HomeworkSubmissionStatus;
import e_learning.demo.lessonprogress.LessonProgressRepository;
import e_learning.demo.teacher.Teacher;
import e_learning.demo.teacher.analytics.dto.InstructorCourseProgressSummary;
import e_learning.demo.teacher.analytics.dto.InstructorProgressDashboardResponse;
import e_learning.demo.teacher.analytics.dto.InstructorStudentProgressRow;
import e_learning.demo.user.Role;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Computes real instructor course progress and student roster analytics from persisted backend data.
 *
 * Documented engagement / at-risk classification (no synthetic metrics):
 * - AT_RISK: (totalLessons > 0 && completionPercent < 30) OR (averageQuizScore != null && averageQuizScore < 50)
 * - HIGH: (totalLessons > 0 && completionPercent >= 75) AND (averageQuizScore == null || averageQuizScore >= 75)
 * - MODERATE: all other enrolled students (including courses with 0 lessons and 0 quizzes).
 */
@Service
@RequiredArgsConstructor
public class InstructorProgressService {

    private final CourseAuthorizationService courseAuthorizationService;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final QuizResultRepository quizResultRepository;
    private final HomeworkSubmissionRepository homeworkSubmissionRepository;

    @Transactional(readOnly = true)
    public InstructorProgressDashboardResponse getProgressDashboard(
            AuthenticatedUser actor,
            String courseId,
            String search,
            InstructorEngagementLevel engagementFilter,
            int page,
            int size) {
        actor.requireAnyRole(Role.ADMIN, Role.TEACHER);

        String normalizedCourseId = StringUtils.hasText(courseId) ? courseId.trim() : null;
        if (normalizedCourseId != null) {
            courseAuthorizationService.requireCanManageCourse(actor, normalizedCourseId);
        }

        List<Course> scopedCourses;
        List<Enrollment> enrollments;
        if (actor.role() == Role.ADMIN) {
            scopedCourses = courseRepository.findAll();
            enrollments = enrollmentRepository.findAllDetailed();
        } else {
            Teacher teacher = courseAuthorizationService.resolveApprovedTeacher(actor.id());
            scopedCourses = courseRepository.findAllByTeacher_Id(teacher.getId());
            enrollments = enrollmentRepository.findAllDetailedByTeacherId(teacher.getId());
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        if (scopedCourses.isEmpty()) {
            return new InstructorProgressDashboardResponse(
                    0, 0, null, 0, List.of(), List.of(), 0, safePage, safeSize, 0);
        }

        List<String> courseIds = scopedCourses.stream().map(Course::getId).toList();

        // Bulk query 1: lesson counts per course
        Map<String, Long> totalLessonsByCourse = new HashMap<>();
        for (Object[] row : lessonRepository.countLessonsByCourseIds(courseIds)) {
            totalLessonsByCourse.put((String) row[0], ((Number) row[1]).longValue());
        }

        // Bulk query 2: completed lesson counts & latest completion timestamp per (student, course)
        Map<String, Long> completedByKey = new HashMap<>();
        Map<String, LocalDateTime> lastActivityByKey = new HashMap<>();
        for (Object[] row : lessonProgressRepository.summarizeCompletedByCourseIds(courseIds)) {
            Long studentId = ((Number) row[0]).longValue();
            String cId = (String) row[1];
            long completed = ((Number) row[2]).longValue();
            LocalDateTime maxAt = (LocalDateTime) row[3];
            String key = studentCourseKey(studentId, cId);
            completedByKey.put(key, completed);
            if (maxAt != null) {
                lastActivityByKey.put(key, maxAt);
            }
        }

        // Bulk query 3: quiz results per (student, course)
        Map<String, List<Double>> quizPercentagesByKey = new HashMap<>();
        for (QuizResult result : quizResultRepository.findAllByCourseIdIn(courseIds)) {
            if (result.getTotalQuestions() == null || result.getTotalQuestions() <= 0) continue;
            String key = studentCourseKey(result.getStudent().getId(), result.getLesson().getCourse().getId());
            double pct = (result.getScore() * 100.0) / result.getTotalQuestions();
            quizPercentagesByKey.computeIfAbsent(key, ignored -> new ArrayList<>()).add(pct);
            mergeLatest(lastActivityByKey, key, result.getSubmittedAt());
        }

        // Bulk query 4: homework submissions per (student, course) and pending count per course
        Map<String, int[]> hwCountsByKey = new HashMap<>(); // [submittedTotal, graded, pending]
        Map<String, Integer> pendingHwByCourse = new HashMap<>();
        for (HomeworkSubmission sub : homeworkSubmissionRepository.findAllByCourseIdIn(courseIds)) {
            String cId = sub.getCourse().getId();
            String key = studentCourseKey(sub.getStudent().getId(), cId);
            int[] counts = hwCountsByKey.computeIfAbsent(key, ignored -> new int[3]);
            counts[0]++;
            if (sub.getStatus() == HomeworkSubmissionStatus.GRADED) {
                counts[1]++;
            } else {
                counts[2]++;
                pendingHwByCourse.merge(cId, 1, Integer::sum);
            }
            mergeLatest(lastActivityByKey, key, sub.getSubmittedAt());
        }

        // Build per-enrollment progress rows
        List<InstructorStudentProgressRow> allRows = new ArrayList<>(enrollments.size());
        Map<String, List<InstructorStudentProgressRow>> rowsByCourse = new LinkedHashMap<>();
        for (Course course : scopedCourses) {
            rowsByCourse.put(course.getId(), new ArrayList<>());
        }

        for (Enrollment enrollment : enrollments) {
            var student = enrollment.getStudent();
            var account = student.getUserAccount();
            var course = enrollment.getCourse();
            String cId = course.getId();
            String key = studentCourseKey(student.getId(), cId);

            long totalLessons = totalLessonsByCourse.getOrDefault(cId, 0L);
            long completedLessons = completedByKey.getOrDefault(key, 0L);
            int completionPercent = totalLessons == 0
                    ? 0
                    : (int) Math.min(100, Math.round((completedLessons * 100.0) / totalLessons));

            List<Double> quizPcts = quizPercentagesByKey.getOrDefault(key, List.of());
            Double avgQuizScore = quizPcts.isEmpty()
                    ? null
                    : Math.round(quizPcts.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;

            int[] hw = hwCountsByKey.getOrDefault(key, new int[3]);
            LocalDateTime lastActivity = lastActivityByKey.getOrDefault(key, enrollment.getEnrolledAt());
            InstructorEngagementLevel engagement = classifyEngagement(totalLessons, completionPercent, avgQuizScore);

            String studentName = account == null
                    ? "Student"
                    : (account.getFirstName() + " " + account.getLastName()).trim();
            String studentPhone = account == null ? "" : account.getPhone();

            InstructorStudentProgressRow row = new InstructorStudentProgressRow(
                    student.getId() + "::" + cId,
                    student.getId(),
                    studentName,
                    studentPhone,
                    student.getYear(),
                    cId,
                    course.getName(),
                    enrollment.getEnrolledAt(),
                    completedLessons,
                    totalLessons,
                    completionPercent,
                    quizPcts.size(),
                    avgQuizScore,
                    hw[0],
                    hw[1],
                    hw[2],
                    lastActivity,
                    engagement);
            allRows.add(row);
            rowsByCourse.computeIfAbsent(cId, ignored -> new ArrayList<>()).add(row);
        }

        // Course summaries
        List<InstructorCourseProgressSummary> courseSummaries = new ArrayList<>();
        for (Course course : scopedCourses) {
            List<InstructorStudentProgressRow> courseRows = rowsByCourse.getOrDefault(course.getId(), List.of());
            int avgCompletion = courseRows.isEmpty()
                    ? 0
                    : (int) Math.round(courseRows.stream().mapToInt(InstructorStudentProgressRow::completionPercent).average().orElse(0.0));
            List<Double> courseQuizScores = courseRows.stream()
                    .map(InstructorStudentProgressRow::averageQuizScore)
                    .filter(s -> s != null)
                    .toList();
            Double avgQuiz = courseQuizScores.isEmpty()
                    ? null
                    : Math.round(courseQuizScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;

            courseSummaries.add(new InstructorCourseProgressSummary(
                    course.getId(),
                    course.getName(),
                    courseRows.size(),
                    totalLessonsByCourse.getOrDefault(course.getId(), 0L),
                    avgCompletion,
                    avgQuiz,
                    pendingHwByCourse.getOrDefault(course.getId(), 0)));
        }

        // Overall KPIs across all owned enrollments
        int overallAvgCompletion = allRows.isEmpty()
                ? 0
                : (int) Math.round(allRows.stream().mapToInt(InstructorStudentProgressRow::completionPercent).average().orElse(0.0));
        List<Double> allQuizScores = allRows.stream()
                .map(InstructorStudentProgressRow::averageQuizScore)
                .filter(s -> s != null)
                .toList();
        Double overallAvgQuizScore = allQuizScores.isEmpty()
                ? null
                : Math.round(allQuizScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;
        int atRiskCount = (int) allRows.stream()
                .filter(r -> r.engagement() == InstructorEngagementLevel.AT_RISK)
                .count();

        // Filter & paginate student roster
        String normalizedSearch = StringUtils.hasText(search) ? search.trim().toLowerCase(Locale.ROOT) : null;
        List<InstructorStudentProgressRow> filtered = allRows.stream()
                .filter(row -> normalizedCourseId == null || row.courseId().equals(normalizedCourseId))
                .filter(row -> engagementFilter == null || row.engagement() == engagementFilter)
                .filter(row -> normalizedSearch == null
                        || row.studentName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || row.courseTitle().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || row.studentPhone().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .toList();

        int fromIndex = Math.min(safePage * safeSize, filtered.size());
        int toIndex = Math.min(fromIndex + safeSize, filtered.size());
        List<InstructorStudentProgressRow> pageRows = filtered.subList(fromIndex, toIndex);
        int totalPages = filtered.isEmpty() ? 0 : (int) Math.ceil(filtered.size() / (double) safeSize);

        return new InstructorProgressDashboardResponse(
                allRows.size(),
                overallAvgCompletion,
                overallAvgQuizScore,
                atRiskCount,
                courseSummaries,
                pageRows,
                filtered.size(),
                safePage,
                safeSize,
                totalPages);
    }

    static InstructorEngagementLevel classifyEngagement(
            long totalLessons,
            int completionPercent,
            Double averageQuizScore) {
        if ((totalLessons > 0 && completionPercent < 30)
                || (averageQuizScore != null && averageQuizScore < 50.0)) {
            return InstructorEngagementLevel.AT_RISK;
        }
        if (totalLessons > 0 && completionPercent >= 75
                && (averageQuizScore == null || averageQuizScore >= 75.0)) {
            return InstructorEngagementLevel.HIGH;
        }
        return InstructorEngagementLevel.MODERATE;
    }

    private static String studentCourseKey(Long studentId, String courseId) {
        return studentId + "::" + courseId;
    }

    private static void mergeLatest(Map<String, LocalDateTime> map, String key, LocalDateTime candidate) {
        if (candidate == null) return;
        map.merge(key, candidate, (existing, next) -> next.isAfter(existing) ? next : existing);
    }
}
