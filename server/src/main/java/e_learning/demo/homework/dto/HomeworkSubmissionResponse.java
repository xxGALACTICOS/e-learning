package e_learning.demo.homework.dto;

import e_learning.demo.homework.HomeworkSubmission;
import e_learning.demo.homework.HomeworkSubmissionStatus;

import java.time.LocalDateTime;

public record HomeworkSubmissionResponse(
        String id,
        String lessonId,
        String lessonTitle,
        String lectureTitle,
        String courseId,
        String courseTitle,
        Long studentId,
        String studentName,
        String studentYear,
        String content,
        String fileUrl,
        String objectKey,
        String fileName,
        String fileSize,
        String contentType,
        String status,
        Integer score,
        Integer maxScore,
        String feedback,
        LocalDateTime submittedAt,
        LocalDateTime gradedAt) {

    public static HomeworkSubmissionResponse from(HomeworkSubmission submission) {
        var lesson = submission.getLesson();
        var course = lesson != null ? lesson.getCourse() : null;
        var student = submission.getStudent();
        var user = student != null ? student.getUserAccount() : null;
        String studentName = user != null
                ? ((user.getFirstName() != null ? user.getFirstName() : "") + " "
                        + (user.getLastName() != null ? user.getLastName() : "")).trim()
                : "Student";
        String status = submission.getStatus() == HomeworkSubmissionStatus.GRADED ? "Graded" : "Pending";
        return new HomeworkSubmissionResponse(
                String.valueOf(submission.getId()),
                lesson != null ? lesson.getId() : null,
                lesson != null ? lesson.getName() : null,
                lesson != null ? lesson.getSectionName() : null,
                course != null ? course.getId() : null,
                course != null ? course.getName() : null,
                student != null ? student.getId() : null,
                studentName,
                student != null ? student.getYear().name() : null,
                submission.getContent(),
                submission.getFileUrl(),
                submission.getObjectKey(),
                submission.getFileName(),
                submission.getFileSize() != null ? formatBytes(submission.getFileSize()) : null,
                submission.getContentType(),
                status,
                submission.getScore(),
                submission.getMaxScore(),
                submission.getFeedback(),
                submission.getSubmittedAt(),
                submission.getGradedAt());
    }

    private static String formatBytes(long bytes) {
        if (bytes < 1024) return bytes + " B";
        String[] units = {"KB", "MB", "GB"};
        double value = bytes;
        int unit = -1;
        do {
            value /= 1024;
            unit++;
        } while (value >= 1024 && unit < units.length - 1);
        return String.format(java.util.Locale.US, value >= 10 ? "%.0f %s" : "%.1f %s", value, units[unit]);
    }
}
