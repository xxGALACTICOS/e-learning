package e_learning.demo.admin;

import e_learning.demo.admin.dto.AdminDashboardStatsResponse;
import e_learning.demo.admin.dto.AdminEnrollStudentRequest;
import e_learning.demo.admin.dto.AdminStudentResponse;
import e_learning.demo.admin.dto.CreateTeacherRequest;
import e_learning.demo.admin.dto.CreateTeacherResponse;
import e_learning.demo.admin.dto.PendingTeacherResponse;
import e_learning.demo.admin.dto.TeacherReviewResponse;
import e_learning.demo.admin.dto.TeacherStudentResponse;
import e_learning.demo.admin.dto.UpdateTeacherRequest;
import e_learning.demo.enrollment.dto.EnrollmentResponse;
import e_learning.demo.teacher.TeacherStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Admin-only management endpoints.")
public class AdminController {

    private final AdminService adminService;

    @PostMapping("/teachers")
    @Operation(summary = "Create/approve a teacher account",
            description = "Protected: ADMIN (cookieAuth). Creates a teacher account.",
            security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Teacher created", content = @Content(schema = @Schema(implementation = CreateTeacherResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "409", description = "Conflict (e.g. phone already used)", content = @Content)
    })
    public ResponseEntity<CreateTeacherResponse> createTeacher(
            @Valid @RequestBody CreateTeacherRequest request,
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createTeacher(request, Long.valueOf(principal)));
    }

    @GetMapping("/teachers")
    @Operation(summary = "List teachers", description = "Protected: ADMIN (cookieAuth). Lists all teachers.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Teachers list"), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content)})
    public ResponseEntity<List<PendingTeacherResponse>> getTeachers() {
        return ResponseEntity.ok(adminService.getAllTeachers());
    }

    @GetMapping("/teachers/pending")
    @Operation(summary = "List pending teachers", description = "Protected: ADMIN (cookieAuth). Lists teachers awaiting approval.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Pending teachers"), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content)})
    public ResponseEntity<List<PendingTeacherResponse>> getPendingTeachers() {
        return ResponseEntity.ok(adminService.getPendingTeachers());
    }

    @PatchMapping("/teachers/{teacherId}")
    @Operation(summary = "Update teacher", description = "Protected: ADMIN (cookieAuth). Updates teacher profile fields.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Teacher updated", content = @Content(schema = @Schema(implementation = PendingTeacherResponse.class))), @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content), @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content), @ApiResponse(responseCode = "409", description = "Conflict", content = @Content)})
    public ResponseEntity<PendingTeacherResponse> updateTeacher(@PathVariable Long teacherId, @Valid @RequestBody UpdateTeacherRequest request) {
        return ResponseEntity.ok(adminService.updateTeacher(teacherId, request));
    }

    @PostMapping("/teachers/{teacherId}/approve")
    @Operation(summary = "Approve a teacher account", description = "Protected: ADMIN (cookieAuth).", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<TeacherReviewResponse> approveTeacher(
            @PathVariable Long teacherId,
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.ok(adminService.reviewTeacher(teacherId, TeacherStatus.APPROVED, Long.valueOf(principal)));
    }

    @PostMapping("/teachers/{teacherId}/reject")
    @Operation(summary = "Reject a teacher account", description = "Protected: ADMIN (cookieAuth).", security = @SecurityRequirement(name = "cookieAuth"))
    public ResponseEntity<TeacherReviewResponse> rejectTeacher(
            @PathVariable Long teacherId,
            @AuthenticationPrincipal String principal) {
        return ResponseEntity.ok(adminService.reviewTeacher(teacherId, TeacherStatus.REJECTED, Long.valueOf(principal)));
    }

    @DeleteMapping("/teachers/{teacherId}")
    @Operation(summary = "Delete teacher", description = "Protected: ADMIN (cookieAuth). Deletes a teacher and its user account.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "204", description = "Deleted"), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content), @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content)})
    public ResponseEntity<Void> deleteTeacher(@PathVariable Long teacherId) {
        adminService.deleteTeacher(teacherId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/students")
    @Operation(summary = "List students", description = "Protected: ADMIN (cookieAuth). Lists all students.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Students list"), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content)})
    public ResponseEntity<List<AdminStudentResponse>> getStudents() {
        return ResponseEntity.ok(adminService.getAllStudents());
    }

    @DeleteMapping("/students/{studentId}")
    @Operation(summary = "Delete student", description = "Protected: ADMIN (cookieAuth). Permanently deletes a student, their user account, enrollments, progress, quiz results, and homework submissions.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Student deleted"),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "404", description = "Student not found", content = @Content)
    })
    public ResponseEntity<Void> deleteStudent(@PathVariable Long studentId) {
        adminService.deleteStudent(studentId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/students/{studentId}/enrollments")
    @Operation(summary = "Enroll student in a course", description = "Protected: ADMIN (cookieAuth). Enrolls a student in any course.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Student enrolled", content = @Content(schema = @Schema(implementation = EnrollmentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid request", content = @Content),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "404", description = "Student or course not found", content = @Content),
            @ApiResponse(responseCode = "409", description = "Student already enrolled in course", content = @Content)
    })
    public ResponseEntity<EnrollmentResponse> enrollStudent(
            @PathVariable Long studentId,
            @Valid @RequestBody AdminEnrollStudentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.enrollStudentInCourse(studentId, request.getCourseId()));
    }

    @DeleteMapping("/students/{studentId}/enrollments/{courseId}")
    @Operation(summary = "Remove student from a course", description = "Protected: ADMIN (cookieAuth). Removes a student's enrollment from a course.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Student removed from course"),
            @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content),
            @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content),
            @ApiResponse(responseCode = "404", description = "Student or enrollment not found", content = @Content)
    })
    public ResponseEntity<Void> unenrollStudent(
            @PathVariable Long studentId,
            @PathVariable String courseId) {
        adminService.unenrollStudentFromCourse(studentId, courseId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/teachers/{teacherId}/students")
    @Operation(summary = "List students of a teacher", description = "Protected: ADMIN (cookieAuth). Lists students enrolled in courses owned by the given teacher.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Students list"), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content), @ApiResponse(responseCode = "404", description = "Teacher not found", content = @Content)})
    public ResponseEntity<List<TeacherStudentResponse>> getTeacherStudents(@PathVariable Long teacherId) {
        return ResponseEntity.ok(adminService.getStudentsForTeacher(teacherId));
    }

    @GetMapping("/stats")
    @Operation(summary = "Get admin dashboard stats", description = "Protected: ADMIN (cookieAuth). Returns basic counts for dashboard.", security = @SecurityRequirement(name = "cookieAuth"))
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Stats", content = @Content(schema = @Schema(implementation = AdminDashboardStatsResponse.class))), @ApiResponse(responseCode = "401", description = "Not authenticated", content = @Content), @ApiResponse(responseCode = "403", description = "Not ADMIN", content = @Content)})
    public ResponseEntity<AdminDashboardStatsResponse> getStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }
}
