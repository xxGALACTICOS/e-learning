import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass } from '@ng-icons/heroicons/outline';
import { AdminStudent } from '../../models/admin-student.model';
import { AdminEnrollment } from '../../models/admin-enrollment.model';
import {
  AdminApiService,
  ApiAdminStudent,
} from '../../services/admin-api.service';
import { CourseService } from '../../../courses/services/course.service';
import { GRADE_TO_YEAR } from '../../../courses/services/course-api.adapter';
import { ApiGrade } from '../../../courses/models/course-api.model';
import { InstructorPortalService } from '../../../instructor-portal/services/instructor-portal.service';

const GRADE_YEARS: ApiGrade[] = ['PREP_1', 'PREP_2', 'PREP_3', 'SEC_1', 'SEC_2', 'SEC_3'];

function mapApiStudent(student: ApiAdminStudent): AdminStudent {
  return {
    id: student.id,
    firstName: student.firstName ?? '',
    lastName: student.lastName ?? '',
    phone: student.phone ?? '',
    year: student.year,
    createdAt: student.createdAt ?? '',
  };
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const payload = (error as { error?: unknown }).error;
    if (typeof payload === 'string' && payload.trim()) return payload.trim();
    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>;
      for (const key of ['message', 'detail', 'error']) {
        const value = record[key];
        if (typeof value === 'string' && value.trim()) return value.trim();
      }
    }
    const status = (error as { status?: number }).status;
    if (status === 409) return 'This phone number is already registered.';
    if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
}

@Component({
  selector: 'app-admin-students',
  imports: [ReactiveFormsModule, DialogModule, NgIcon, DatePipe],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass })],
  templateUrl: './students.html',
})
export class Students implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly courseService = inject(CourseService);
  private readonly portal = inject(InstructorPortalService);
  private readonly fb = inject(FormBuilder);

  readonly students = signal<AdminStudent[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly enrollments = signal<AdminEnrollment[]>([]);
  readonly search = signal('');
  readonly year = signal('');
  readonly page = signal(0);
  readonly selected = signal<AdminStudent | null>(null);
  showEdit = false;
  showDelete = false;
  showCourses = false;
  adding = false;
  error = '';
  enrollError = '';
  readonly years = GRADE_YEARS;
  readonly totalStudents = computed(() => this.students().length);
  readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: ['', Validators.required],
    year: ['', Validators.required],
  });
  readonly enrollForm = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
  });
  readonly filteredStudents = computed(() =>
    this.students().filter(
      (student) =>
        ((student.firstName + ' ' + student.lastName)
          .toLowerCase()
          .includes(this.search().trim().toLowerCase()) ||
          student.phone.includes(this.search().trim())) &&
        (!this.year() || student.year === this.year()),
    ),
  );
  readonly pagedStudents = computed(() =>
    this.filteredStudents().slice(this.page() * 5, this.page() * 5 + 5),
  );
  readonly enrolled = computed(() =>
    this.enrollments().filter((enrollment) => enrollment.studentId === this.selected()?.id),
  );
  readonly availableCourses = computed(() =>
    this.courseService
      .courses()
      .filter((course) => !this.enrolled().some((enrollment) => enrollment.courseId === course.id)),
  );

  ngOnInit(): void {
    void this.loadStudents();
    void this.loadEnrollments();
    void this.portal.loadAllCourses();
  }

  async loadEnrollments(): Promise<void> {
    try {
      const enrollments = await this.adminApi.listEnrollments();
      this.enrollments.set(
        enrollments.map((entry) => ({
          id: entry.id,
          studentId: entry.studentId,
          courseId: entry.courseId,
          enrolledAt: entry.enrolledAt ?? '',
        })),
      );
    } catch {
      // Enrollment counts degrade gracefully when the endpoint is unavailable.
    }
  }

  async loadStudents(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const students = await this.adminApi.listStudents();
      this.students.set(students.map(mapApiStudent));
    } catch {
      this.loadError.set(
        'Could not load students from the server. Check your connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  yearLabel(year: string): string {
    return GRADE_TO_YEAR[year as ApiGrade] ?? year;
  }

  courseTitle(courseId: string): string {
    return this.courseService.getCourseById(courseId)?.title ?? courseId;
  }

  getStudentCourses(studentId: number): AdminEnrollment[] {
    return this.enrollments().filter((enrollment) => enrollment.studentId === studentId);
  }

  openEdit(student: AdminStudent) {
    this.selected.set(student);
    this.form.reset({
      firstName: student.firstName,
      lastName: student.lastName,
      phone: student.phone,
      year: student.year,
    });
    this.error = '';
    this.showEdit = true;
  }

  async saveStudent(): Promise<void> {
    const student = this.selected();
    const form = this.form.getRawValue();
    const data = {
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim(),
    };
    if (
      !student ||
      this.form.invalid ||
      !data.firstName ||
      !data.lastName ||
      !data.phone ||
      !this.years.includes(data.year as ApiGrade)
    ) {
      this.error = 'Please enter all required fields correctly.';
      return;
    }
    if (this.students().some((entry) => entry.id !== student.id && entry.phone === data.phone)) {
      this.error = 'Phone already exists.';
      return;
    }
    this.error = '';
    try {
      await this.adminApi.updateStudent(student.id, {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        year: data.year as ApiGrade,
      });
      this.students.update((list) =>
        list.map((entry) => (entry.id === student.id ? { ...entry, ...data } : entry)),
      );
      this.page.set(0);
      this.showEdit = false;
    } catch (error) {
      this.error = apiErrorMessage(error, 'Could not update the student. Please try again.');
    }
  }

  openDelete(student: AdminStudent) {
    this.selected.set(student);
    this.showDelete = true;
  }

  async deleteStudent(): Promise<void> {
    const student = this.selected();
    if (!student) {
      this.showDelete = false;
      return;
    }
    try {
      await this.adminApi.deleteStudent(student.id);
      this.students.update((list) => list.filter((entry) => entry.id !== student.id));
      this.enrollments.update((list) =>
        list.filter((enrollment) => enrollment.studentId !== student.id),
      );
      this.loadError.set(null);
      this.page.set(0);
    } catch (error) {
      this.loadError.set(apiErrorMessage(error, 'Could not delete the student. Please try again.'));
    } finally {
      this.showDelete = false;
    }
  }

  openCourses(student: AdminStudent) {
    this.selected.set(student);
    this.adding = false;
    this.enrollError = '';
    this.enrollForm.reset();
    this.showCourses = true;
  }

  async enrollStudent(): Promise<void> {
    const student = this.selected();
    if (!student || this.enrollForm.invalid) {
      this.enrollError = 'Select a course.';
      return;
    }
    const { courseId } = this.enrollForm.getRawValue();
    if (!this.courseService.getCourseById(courseId)) {
      this.enrollError = 'Course not found.';
      return;
    }
    if (this.getStudentCourses(student.id).some((entry) => entry.courseId === courseId)) {
      this.enrollError = 'Student is already enrolled in this course.';
      return;
    }
    this.enrollError = '';
    try {
      const created = await this.adminApi.createEnrollment({ studentId: student.id, courseId });
      this.enrollments.update((list) => [
        ...list,
        {
          id: created.id,
          studentId: created.studentId,
          courseId: created.courseId,
          enrolledAt: created.enrolledAt ?? new Date().toISOString(),
        },
      ]);
      this.adding = false;
      this.enrollForm.reset();
    } catch (error) {
      this.enrollError = apiErrorMessage(
        error,
        'Could not enroll the student in this course. Please try again.',
      );
    }
  }

  async removeEnrollment(enrollment: AdminEnrollment): Promise<void> {
    this.enrollError = '';
    try {
      await this.adminApi.deleteEnrollment(enrollment.id);
      this.enrollments.update((list) => list.filter((entry) => entry.id !== enrollment.id));
    } catch (error) {
      this.enrollError = apiErrorMessage(
        error,
        'Could not remove the enrollment. Please try again.',
      );
    }
  }
}
