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
    // The admin students endpoint does not return a creation date.
    createdAt: '',
  };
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
    // Needed for the local-only enroll dialog; the backend has no admin course/enrollment listing.
    void this.portal.loadAllCourses();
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

  saveStudent() {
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
    // No backend endpoint exists to update a student yet, so keep this change local.
    this.students.update((list) =>
      list.map((entry) => (entry.id === student.id ? { ...entry, ...data } : entry)),
    );
    this.page.set(0);
    this.showEdit = false;
  }

  openDelete(student: AdminStudent) {
    this.selected.set(student);
    this.showDelete = true;
  }

  deleteStudent() {
    const student = this.selected();
    if (student) {
      // No backend endpoint exists to delete a student yet, so keep this change local.
      this.students.update((list) => list.filter((entry) => entry.id !== student.id));
      this.enrollments.update((list) =>
        list.filter((enrollment) => enrollment.studentId !== student.id),
      );
    }
    this.page.set(0);
    this.showDelete = false;
  }

  openCourses(student: AdminStudent) {
    this.selected.set(student);
    this.adding = false;
    this.enrollError = '';
    this.enrollForm.reset();
    this.showCourses = true;
  }

  enrollStudent() {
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
    const id = Math.max(0, ...this.enrollments().map((entry) => entry.id)) + 1;
    // No backend endpoint exists to enroll a student from the admin panel yet.
    this.enrollments.update((list) => [
      ...list,
      { id, studentId: student.id, courseId, enrolledAt: new Date().toISOString() },
    ]);
    this.adding = false;
    this.enrollForm.reset();
  }
}
