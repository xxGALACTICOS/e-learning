package e_learning.demo.lessonprogress;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import e_learning.demo.Course.Course;
import e_learning.demo.Lesson.LessonRepository;
import e_learning.demo.Lesson.Types.Quiz.QuizResult;
import e_learning.demo.Lesson.Types.Quiz.QuizResultRepository;
import e_learning.demo.enrollment.Enrollment;
import e_learning.demo.enrollment.EnrollmentRepository;
import e_learning.demo.lessonprogress.dto.InstructorProgressRow;
import e_learning.demo.student.Student;
import e_learning.demo.user.UserAccount;

@Service
public class InstructorProgressService {

    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final QuizResultRepository quizResultRepository;

    public InstructorProgressService(
            EnrollmentRepository enrollmentRepository,
            LessonRepository lessonRepository,
            LessonProgressRepository lessonProgressRepository,
            QuizResultRepository quizResultRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.quizResultRepository = quizResultRepository;
    }

    @Transactional(readOnly = true)
    public List<InstructorProgressRow> listProgress(String courseId) {
        List<Enrollment> enrollments = StringUtils.hasText(courseId)
                ? this.enrollmentRepository.findAllByCourse_Id(courseId)
                : this.enrollmentRepository.findAll();
        List<InstructorProgressRow> rows = new ArrayList<>();
        for (Enrollment enrollment : enrollments) {
            Student student = enrollment.getStudent();
            Course course = enrollment.getCourse();
            if (student == null || course == null || course.isDeleted()) {
                continue;
            }
            long totalLessons = this.lessonRepository.findByCourseIdOrderByPositionAsc(course.getId()).size();
            long completedLessons = this.lessonProgressRepository
                    .countByStudent_IdAndLesson_Course_Id(student.getId(), course.getId());
            double completionPercent = totalLessons > 0
                    ? Math.round((completedLessons * 10000.0 / totalLessons)) / 100.0
                    : 0.0;

            List<QuizResult> quizResults = this.quizResultRepository
                    .findAllByStudent_IdAndLesson_Course_Id(student.getId(), course.getId());
            double averageScore = quizResults.stream()
                    .filter(result -> result.getTotalQuestions() != null && result.getTotalQuestions() > 0)
                    .mapToDouble(result -> (result.getScore() * 100.0) / result.getTotalQuestions())
                    .average()
                    .orElse(0.0);
            averageScore = Math.round(averageScore * 100.0) / 100.0;

            String engagement = completionPercent >= 75.0
                    ? "High"
                    : (completionPercent >= 40.0 || averageScore >= 50.0 ? "Moderate" : "At Risk");

            UserAccount user = student.getUserAccount();
            String studentName = user == null
                    ? "Student #" + student.getId()
                    : ((user.getFirstName() != null ? user.getFirstName() : "") + " "
                            + (user.getLastName() != null ? user.getLastName() : "")).trim();
            if (studentName.isBlank()) {
                studentName = "Student #" + student.getId();
            }
            rows.add(new InstructorProgressRow(
                    enrollment.getId(),
                    student.getId(),
                    studentName,
                    student.getYear(),
                    course.getId(),
                    course.getName(),
                    totalLessons,
                    completedLessons,
                    completionPercent,
                    averageScore,
                    engagement));
        }
        return rows;
    }
}
