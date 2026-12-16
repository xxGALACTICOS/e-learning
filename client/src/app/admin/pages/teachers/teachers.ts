import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass } from '@ng-icons/heroicons/outline';
import { AdminTeacher } from '../../models/admin-teacher.model';
import { ApiSubject } from '../../../courses/models/course-api.model';
import { ApiAdminTeacher, AdminApiService } from '../../services/admin-api.service';
import { TeacherApiService } from '../../../instructor-portal/services/teacher-api.service';

const SUBJECT_OPTIONS: { value: ApiSubject; label: string }[] = [
  { value: 'MATHEMATICS', label: 'Mathematics' },
  { value: 'ARABIC', label: 'Arabic' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'SCIENCE', label: 'Science' },
  { value: 'SOCIAL_STUDIES', label: 'Social Studies' },
];

function subjectFromSpecialization(value?: string | null): ApiSubject {
  if (!value) return 'MATHEMATICS';
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  const byEnum = SUBJECT_OPTIONS.find((option) => option.value === normalized);
  if (byEnum) return byEnum.value;
  const byLabel = SUBJECT_OPTIONS.find(
    (option) => option.label.toLowerCase() === value.trim().toLowerCase(),
  );
  return byLabel?.value ?? 'MATHEMATICS';
}

function mapApiTeacher(teacher: ApiAdminTeacher): AdminTeacher {
  return {
    id: teacher.teacherId,
    firstName: teacher.firstName ?? '',
    lastName: teacher.lastName ?? '',
    email: teacher.email ?? '',
    phone: teacher.phone ?? undefined,
    subject: teacher.specialization ?? undefined,
    createdAt: teacher.registeredAt ?? '',
    status: teacher.status,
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
    if (status === 403) return 'Only admins can manage instructors.';
    if (status === 409) return 'This phone number or email is already registered.';
    if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
}

@Component({
  selector: 'app-admin-teachers',
  imports: [ReactiveFormsModule, DialogModule, NgIcon, DatePipe],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass })],
  templateUrl: './teachers.html',
})
export class Teachers implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly teacherApi = inject(TeacherApiService);
  private readonly fb = inject(FormBuilder);
  readonly subjectOptions = SUBJECT_OPTIONS;
  readonly teachers = signal<AdminTeacher[]>([]);
  readonly totalTeachers = computed(() => this.teachers().length);
  readonly search = signal('');
  readonly page = signal(0);
  readonly loading = signal(false);
  readonly creating = signal(false);
  readonly pageError = signal<string | null>(null);
  readonly inviteLink = signal('');
  readonly inviteExpiresAt = signal<string | null>(null);
  readonly copied = signal(false);
  showFormDialog = false;
  showInviteDialog = false;
  showDeleteDialog = false;
  selectedTeacher: AdminTeacher | null = null;
  error = '';
  private copyFeedbackTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly teacherForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^01[0125]\d{8}$/)],
    subject: ['MATHEMATICS' as ApiSubject, Validators.required],
  });

  readonly filteredTeachers = computed(() => {
    const search = this.search().trim().toLowerCase();
    return this.teachers().filter(teacher =>
      (teacher.firstName + ' ' + teacher.lastName).toLowerCase().includes(search) ||
      teacher.email.toLowerCase().includes(search)
    );
  });

  readonly pagedTeachers = computed(() => this.filteredTeachers().slice(this.page() * 5, this.page() * 5 + 5));

  ngOnInit(): void {
    void this.loadTeachers();
  }

  async loadTeachers(): Promise<void> {
    this.loading.set(true);
    this.pageError.set(null);
    try {
      const teachers = await this.adminApi.listTeachers();
      this.teachers.set(teachers.map(mapApiTeacher));
    } catch (error) {
      this.pageError.set(
        apiErrorMessage(error, 'Could not load teachers. Please check your connection and retry.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  async createInstructor(): Promise<void> {
    if (this.creating()) return;
    this.pageError.set(null);
    this.creating.set(true);
    try {
      // POST /api/v1/admin/teachers/invites returns a one-time token + signup URL.
      const invite = await this.teacherApi.createInvite({});
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      this.inviteLink.set(`${origin}/signup_ins/${invite.token}`);
      this.inviteExpiresAt.set(invite.expiresAt);
      this.copied.set(false);
      this.showInviteDialog = true;
    } catch (error) {
      this.pageError.set(
        apiErrorMessage(error, 'Could not create an instructor invitation link.'),
      );
    } finally {
      this.creating.set(false);
    }
  }

  async copyInviteLink(): Promise<void> {
    const link = this.inviteLink();
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const input = document.getElementById('instructor-invite-link') as HTMLInputElement | null;
      input?.select();
      document.execCommand?.('copy');
    }
    this.copied.set(true);
    if (this.copyFeedbackTimeout) clearTimeout(this.copyFeedbackTimeout);
    this.copyFeedbackTimeout = setTimeout(() => this.copied.set(false), 2000);
  }

  openEditDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.error = '';
    this.teacherForm.reset({
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      email: teacher.email,
      phone: teacher.phone ?? '',
      subject: subjectFromSpecialization(teacher.subject),
    });
    this.showFormDialog = true;
  }

  async saveTeacher(): Promise<void> {
    this.error = '';
    if (!this.selectedTeacher) return;
    if (this.teacherForm.invalid) {
      this.teacherForm.markAllAsTouched();
      this.error = 'Please enter all required fields correctly.';
      return;
    }
    const form = this.teacherForm.getRawValue();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (!firstName || !lastName) {
      this.error = 'First name and last name are required.';
      return;
    }
    const phone = form.phone.trim();
    if (!/^01[0125]\d{8}$/.test(phone)) {
      this.error = 'Enter a valid 11-digit Egyptian mobile number (e.g. 01012345678).';
      return;
    }
    try {
      // PATCH /api/v1/admin/teachers/{teacherId}
      await this.adminApi.updateTeacher(this.selectedTeacher.id, {
        firstName,
        lastName,
        email: form.email.trim(),
        phone,
        subject: form.subject,
      });
      await this.loadTeachers();
      this.teacherForm.reset();
      this.showFormDialog = false;
    } catch (error) {
      this.error = apiErrorMessage(error, 'Could not update the teacher. Please try again.');
    }
  }

  openDeleteDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.showDeleteDialog = true;
  }

  async approveTeacher(teacher: AdminTeacher): Promise<void> {
    this.pageError.set(null);
    try {
      await this.adminApi.approveTeacher(teacher.id);
      await this.loadTeachers();
    } catch (error) {
      this.pageError.set(
        apiErrorMessage(error, 'Could not approve the teacher. Please try again.'),
      );
    }
  }

  async rejectTeacher(teacher: AdminTeacher): Promise<void> {
    this.pageError.set(null);
    try {
      await this.adminApi.rejectTeacher(teacher.id);
      await this.loadTeachers();
    } catch (error) {
      this.pageError.set(
        apiErrorMessage(error, 'Could not reject the teacher. Please try again.'),
      );
    }
  }

  async deleteTeacher(): Promise<void> {
    const teacher = this.selectedTeacher;
    if (!teacher) return;
    this.pageError.set(null);
    try {
      // DELETE /api/v1/admin/teachers/{teacherId}
      await this.adminApi.deleteTeacher(teacher.id);
      await this.loadTeachers();
      this.page.set(0);
    } catch (error) {
      this.pageError.set(apiErrorMessage(error, 'Could not delete the teacher. Please try again.'));
    } finally {
      this.showDeleteDialog = false;
      this.selectedTeacher = null;
    }
  }
}
