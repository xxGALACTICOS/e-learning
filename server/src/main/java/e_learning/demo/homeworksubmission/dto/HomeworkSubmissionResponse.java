package e_learning.demo.homeworksubmission.dto;

import e_learning.demo.constants.GradeEnum;
import e_learning.demo.homeworksubmission.HomeworkSubmission;
import e_learning.demo.homeworksubmission.HomeworkSubmissionStatus;
import java.time.LocalDateTime;

public record HomeworkSubmissionResponse(
        String id,
        String courseId,
        String courseName,
        String sectionName,
        String lessonId,
        String lessonName,
        Long studentId,
        String studentName,
        GradeEnum studentYear,
        String fileName,
        String contentType,
        Long sizeBytes,
        String downloadUrl,
        HomeworkSubmissionStatus status,
        Integer score,
        Integer maxScore,
        String feedback,
        LocalDateTime submittedAt,
        LocalDateTime gradedAt
) {
    public static HomeworkSubmissionResponse from(HomeworkSubmission submission) {
        var student = submission.getStudent();
        var account = student.getUserAccount();
        var lesson = submission.getLesson();
        var course = submission.getCourse();
        String studentName = account == null
                ? "Student"
                : (account.getFirstName() + " " + account.getLastName()).trim();

        return new HomeworkSubmissionResponse(
                String.valueOf(submission.getId()),
                course.getId(),
                course.getName(),
                lesson.getSectionName(),
                lesson.getId(),
                lesson.getName(),
                student.getId(),
                studentName,
                student.getYear(),
                submission.getFileName(),
                submission.getContentType(),
                submission.getSizeBytes(),
                "/api/v1/homework-submissions/" + submission.getId() + "/file",
                submission.getStatus(),
                submission.getScore(),
                submission.getMaxScore(),
                submission.getFeedback(),
                submission.getSubmittedAt(),
                submission.getGradedAt());
    }
}
