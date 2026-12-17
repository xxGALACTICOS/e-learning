import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { AdminService, AdminTeacher } from '../../services/admin.service';

@Component({
  selector: 'app-admin-teachers',
  imports: [ReactiveFormsModule, DialogModule, DatePipe],
  templateUrl: './teachers.html',
})
export class Teachers {
  readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  readonly teachers = this.adminService.teachers;
  readonly totalTeachers = this.adminService.totalTeachers;
  readonly search = signal('');
  readonly page = signal(0);
  readonly subjects = ['MATHEMATICS', 'ARABIC', 'ENGLISH', 'SCIENCE', 'SOCIAL_STUDIES'];
  showFormDialog = false;
  showDeleteDialog = false;
  selectedTeacher: AdminTeacher | null = null;
  readonly saving = signal(false);
  readonly actionMessage = signal('');
  readonly actionError = signal('');
  error = '';
  inviteUrl = '';
  inviteExpiresAt = '';
  inviteCopied = false;

  readonly teacherForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: ['', Validators.required],
    subject: ['MATHEMATICS', Validators.required],
    password: [''],
    confirmPassword: [''],
    bio: [''],
  });

  readonly filteredTeachers = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.teachers().filter(teacher =>
      (teacher.firstName + ' ' + teacher.lastName).toLowerCase().includes(query) ||
      (teacher.phone ?? '').includes(query)
    );
  });
  readonly pagedTeachers = computed(() => this.filteredTeachers().slice(this.page() * 10, this.page() * 10 + 10));

  subjectLabel(subject: string | null | undefined): string {
    switch (subject) {
      case 'MATHEMATICS': return 'الرياضيات';
      case 'ARABIC': return 'اللغة العربية';
      case 'ENGLISH': return 'اللغة الإنجليزية';
      case 'SCIENCE': return 'العلوم';
      case 'SOCIAL_STUDIES': return 'الدراسات الاجتماعية';
      default: return subject || '—';
    }
  }

  statusLabel(status: AdminTeacher['status']): string {
    switch (status) {
      case 'PENDING': return 'قيد المراجعة';
      case 'APPROVED': return 'معتمد';
      case 'REJECTED': return 'مرفوض';
    }
  }

  openAddDialog() {
    this.selectedTeacher = null;
    this.error = '';
    this.inviteUrl = '';
    this.inviteExpiresAt = '';
    this.inviteCopied = false;
    this.teacherForm.controls.firstName.clearValidators();
    this.teacherForm.controls.lastName.clearValidators();
    this.teacherForm.controls.phone.clearValidators();
    this.teacherForm.updateValueAndValidity();
    this.teacherForm.reset({ firstName: '', lastName: '', phone: '', subject: 'MATHEMATICS', password: '', confirmPassword: '', bio: '' });
    this.showFormDialog = true;
  }

  openEditDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.teacherForm.controls.firstName.setValidators(Validators.required);
    this.teacherForm.controls.lastName.setValidators(Validators.required);
    this.error = '';
    this.teacherForm.controls.firstName.updateValueAndValidity();
    this.teacherForm.controls.lastName.updateValueAndValidity();
    this.teacherForm.reset({
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      phone: teacher.phone ?? '',
      subject: this.subjects.includes(teacher.specialization ?? '') ? teacher.specialization! : 'MATHEMATICS',
      password: '',
      confirmPassword: '',
      bio: teacher.bio ?? '',
    });
    this.showFormDialog = true;
  }

  async saveTeacher() {
    this.error = '';
    if (this.teacherForm.invalid) {
      this.teacherForm.markAllAsTouched();
      this.error = 'يرجى إدخال جميع الحقول المطلوبة بشكل صحيح.';
      return;
    }
    const form = this.teacherForm.getRawValue();
    this.saving.set(true);
    try {
      if (this.selectedTeacher) {
        await this.adminService.updateTeacher(this.selectedTeacher.id, {
          firstName: form.firstName.trim(), lastName: form.lastName.trim(),
          phone: form.phone.trim() || undefined,
          subject: form.subject, bio: form.bio.trim(),
          ...(form.password ? { password: form.password } : {}),
        });
      } else {
        const invite = await this.adminService.createTeacherInvite({
          firstName: form.firstName.trim() || undefined,
          lastName: form.lastName.trim() || undefined,
          phone: form.phone.trim() || undefined,
          subject: form.subject,
          note: form.bio.trim() || undefined,
        });
        if (!invite.signupUrl || !invite.token) {
          throw new Error('لم يتمكن الخادم من إنشاء رابط دعوة صالح. يرجى مراجعة إعدادات النظام.');
        }
        this.inviteUrl = invite.signupUrl;
        this.inviteExpiresAt = invite.expiresAt;
        this.inviteCopied = false;
      }
      if (this.selectedTeacher) {
        this.showFormDialog = false;
        this.selectedTeacher = null;
      }
    } catch (error) {
      this.error = this.errorMessage(error, 'تعذر حفظ بيانات المعلم.');
    } finally { this.saving.set(false); }
  }

  async copyInviteLink(): Promise<void> {
    if (!this.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(this.inviteUrl);
      this.inviteCopied = true;
    } catch {
      this.error = 'تعذر النسخ تلقائياً. يرجى تحديد الرابط ونسخه يدوياً.';
    }
  }

  async reviewTeacher(teacher: AdminTeacher, decision: 'approve' | 'reject') {
    this.actionMessage.set('');
    this.actionError.set('');
    this.saving.set(true);
    try {
      if (decision === 'approve') {
        await this.adminService.approveTeacher(teacher.id);
        this.actionMessage.set(`تم اعتماد المعلم ${teacher.firstName} ${teacher.lastName}.`);
      } else {
        await this.adminService.rejectTeacher(teacher.id);
        this.actionMessage.set(`تم رفض طلب المعلم ${teacher.firstName} ${teacher.lastName}.`);
      }
    } catch (error) {
      this.actionError.set(this.errorMessage(error, 'تعذر تحديث حالة اعتماد المعلم.'));
    } finally {
      this.saving.set(false);
    }
  }

  openDeleteDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.error = '';
    this.showDeleteDialog = true;
  }

  async deleteTeacher() {
    if (!this.selectedTeacher) return;
    this.saving.set(true);
    try {
      await this.adminService.deleteTeacher(this.selectedTeacher.id);
      this.showDeleteDialog = false;
      this.selectedTeacher = null;
      this.page.set(0);
    } catch (error) {
      this.error = this.errorMessage(error, 'تعذر حذف المعلم.');
    } finally { this.saving.set(false); }
  }

  private errorMessage(error: unknown, fallback: string): string {
    const value = error as { error?: { detail?: string; message?: string }; message?: string };
    return value?.error?.detail ?? value?.error?.message ?? value?.message ?? fallback;
  }
}
