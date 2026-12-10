package e_learning.demo.lessonprogress;

import e_learning.demo.Lesson.Lesson;
import e_learning.demo.Lesson.LessonService;
import e_learning.demo.Lesson.LessonType;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import e_learning.demo.enrollment.EnrollmentService;
import e_learning.demo.common.BadRequestException;
import e_learning.demo.lessonprogress.dto.CourseProgressResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LessonProgressService {
    private final LessonProgressRepository progressRepository;
    private final LessonService lessonService;
    private final StudentService studentService;
    private final EnrollmentService enrollmentService;

    @Transactional
    public void completeLesson(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        if (lesson.getType() == LessonType.QUIZ) {
            throw new BadRequestException("Submit the quiz to complete this lesson.");
        }
        saveCompletion(phone, lessonId);
    }

    // Internal use only, after a quiz submission has been graded and saved.
    @Transactional
    public void completeQuiz(String phone, String lessonId) {
        Lesson lesson = lessonService.getLessonById(lessonId);
        enrollmentService.requireEnrollment(phone, lesson.getCourseId());
        if (lesson.getType() != LessonType.QUIZ) {
            throw new BadRequestException("Lesson is not a quiz.");
        }
        saveCompletion(phone, lessonId);
    }

    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgress(String phone, String courseId) {
        enrollmentService.requireEnrollment(phone, courseId);
        Student student = getStudent(phone);
        long total = lessonService.getLessonsByCourse(courseId).size();
        List<String> completedIds = progressRepository
                .findAllByStudent_IdAndLesson_Course_Id(student.getId(), courseId)
                .stream().map(progress -> progress.getLesson().getId()).toList();
        long completed = completedIds.size();
        double percentage = total == 0 ? 0 : completed * 100.0 / total;
        return new CourseProgressResponse(courseId, total, completed, percentage, completedIds);
    }

    private void saveCompletion(String phone, String lessonId) {
        progressRepository.insertIfAbsent(getStudent(phone).getId(), lessonId);
    }

    private Student getStudent(String phone) {
        return studentService.findByPhone(phone)
                .orElseThrow(() -> new EntityNotFoundException("Student not found"));
    }


}
