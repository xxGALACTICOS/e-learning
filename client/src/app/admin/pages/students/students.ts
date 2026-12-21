import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { findGrade } from '../../../courses/catalog';
import { AdminCourse, AdminService, AdminStudent, AdminStudentEnrollment } from '../../services/admin.service';

@Component({
  selector: 'app-admin-students',
  imports: [DialogModule, DatePipe],
  templateUrl: './students.html',
})
export class Students {
  readonly adminService = inject(AdminService);
  readonly search = signal('');
  readonly year = signal('');
  readonly page = signal(0);
  readonly years = [
    'PRIMARY_3', 'PRIMARY_4', 'PRIMARY_5', 'PRIMARY_6',
    'PREP_1', 'PREP_2', 'PREP_3',
    'SEC_1', 'SEC_2', 'SEC_3',
  ];

  readonly selectedStudentId = signal<number | null>(null);
  readonly selectedCourseId = signal('');
  readonly pendingRemoveCourseId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly actionMessage = signal('');
  readonly actionError = signal('');
  readonly dialogMessage = signal('');
  readonly dialogError = signal('');

  showEnrollmentsDialog = false;
  showDeleteDialog = false;

  readonly filteredStudents = computed(() => this.adminService.students().filter(student =>
    ((student.firstName + ' ' + student.lastName).toLowerCase().includes(this.search().trim().toLowerCase()) ||
      student.phone.includes(this.search().trim())) &&
    (!this.year() || student.year === this.year())
  ));

  readonly pagedStudents = computed(() => this.filteredStudents().slice(this.page() * 10, this.page() * 10 + 10));

  readonly selectedStudent = computed<AdminStudent | null>(() => {
    const id = this.selectedStudentId();
    return id == null ? null : this.adminService.getStudentById(id) ?? null;
  });

  readonly selectedEnrollments = computed<AdminStudentEnrollment[]>(() =>
    this.selectedStudent()?.enrollments ?? []
  );

  readonly availableCourses = computed<AdminCourse[]>(() => {
    const enrolledIds = new Set(this.selectedEnrollments().map(item => item.courseId));
    return this.adminService.courses().filter(course => !enrolledIds.has(course.id));
  });

  yearLabel(code: string): string {
    return findGrade(code)?.label ?? code;
  }

  courseOptionLabel(course: AdminCourse): string {
    const grade = this.yearLabel(course.grade);
    const statusSuffix = course.status === 'DRAFT'
      ? ' (مسودة)'
      : course.status === 'ARCHIVED'
        ? ' (مؤرشف)'
        : '';
    return `${course.name} — ${grade}${statusSuffix}`;
  }

  openEnrollmentsDialog(student: AdminStudent): void {
    this.selectedStudentId.set(student.id);
    this.selectedCourseId.set('');
    this.pendingRemoveCourseId.set(null);
    this.dialogMessage.set('');
    this.dialogError.set('');
    this.showEnrollmentsDialog = true;
    if (this.adminService.courses().length === 0 && !this.adminService.loading().courses) {
      void this.adminService.loadCourses();
    }
  }

  async enrollInSelectedCourse(): Promise<void> {
    const student = this.selectedStudent();
    const courseId = this.selectedCourseId().trim();
    if (!student || !courseId) {
      this.dialogError.set('يرجى اختيار كورس لتسجيل الطالب فيه.');
      return;
    }

    const courseName = this.adminService.getCourseById(courseId)?.name ?? 'الكورس';
    this.saving.set(true);
    this.dialogMessage.set('');
    this.dialogError.set('');
    this.actionError.set('');
    try {
      await this.adminService.enrollStudent(student.id, courseId);
      this.selectedCourseId.set('');
      this.dialogMessage.set(`تم تسجيل الطالب في كورس «${courseName}» بنجاح.`);
      this.actionMessage.set(`تم تسجيل ${student.firstName} ${student.lastName} في كورس «${courseName}».`);
    } catch (error) {
      this.dialogError.set(this.errorMessage(error, 'تعذر تسجيل الطالب في الكورس.'));
    } finally {
      this.saving.set(false);
    }
  }

  requestRemoveEnrollment(courseId: string): void {
    this.pendingRemoveCourseId.set(courseId);
    this.dialogError.set('');
  }

  cancelRemoveEnrollment(): void {
    this.pendingRemoveCourseId.set(null);
  }

  async confirmRemoveEnrollment(enrollment: AdminStudentEnrollment): Promise<void> {
    const student = this.selectedStudent();
    if (!student) return;

    this.saving.set(true);
    this.dialogMessage.set('');
    this.dialogError.set('');
    this.actionError.set('');
    try {
      await this.adminService.unenrollStudent(student.id, enrollment.courseId);
      this.pendingRemoveCourseId.set(null);
      this.dialogMessage.set(`تمت إزالة الطالب من كورس «${enrollment.courseName}».`);
      this.actionMessage.set(`تمت إزالة ${student.firstName} ${student.lastName} من كورس «${enrollment.courseName}».`);
    } catch (error) {
      this.dialogError.set(this.errorMessage(error, 'تعذر إزالة الطالب من الكورس.'));
    } finally {
      this.saving.set(false);
    }
  }

  openDeleteDialog(student: AdminStudent): void {
    this.selectedStudentId.set(student.id);
    this.dialogError.set('');
    this.showDeleteDialog = true;
  }

  async deleteStudent(): Promise<void> {
    const student = this.selectedStudent();
    if (!student) return;

    const fullName = `${student.firstName} ${student.lastName}`.trim();
    this.saving.set(true);
    this.dialogError.set('');
    this.actionMessage.set('');
    this.actionError.set('');
    try {
      await this.adminService.deleteStudent(student.id);
      this.showDeleteDialog = false;
      this.selectedStudentId.set(null);
      const maxPage = Math.max(0, Math.ceil(this.filteredStudents().length / 10) - 1);
      if (this.page() > maxPage) {
        this.page.set(maxPage);
      }
      this.actionMessage.set(`تم حذف الطالب «${fullName}» نهائياً.`);
    } catch (error) {
      this.dialogError.set(this.errorMessage(error, 'تعذر حذف الطالب.'));
    } finally {
      this.saving.set(false);
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    const value = error as { error?: { detail?: string; message?: string }; message?: string };
    return value?.error?.detail ?? value?.error?.message ?? value?.message ?? fallback;
  }
}
