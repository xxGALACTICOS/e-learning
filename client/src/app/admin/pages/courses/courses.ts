import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass, heroBookOpen } from '@ng-icons/heroicons/outline';
import { findGrade } from '../../../courses/catalog';
import { AdminCourse, AdminService } from '../../services/admin.service';

@Component({
  selector: 'app-admin-courses',
  imports: [ReactiveFormsModule, DialogModule, NgIcon],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass, heroBookOpen })],
  templateUrl: './courses.html',
})
export class Courses {
  readonly service = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  readonly search = signal('');
  readonly grade = signal('');
  readonly statusFilter = signal('');
  readonly page = signal(0);
  readonly pageSize = 8;
  readonly years = ['PRIMARY_3', 'PRIMARY_4', 'PRIMARY_5', 'PRIMARY_6', 'PREP_1', 'PREP_2', 'PREP_3', 'SEC_1', 'SEC_2', 'SEC_3'];
  readonly statuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
  readonly approvedTeachers = computed(() =>
    this.service.teachers().filter((t) => t.status === 'APPROVED'),
  );
  readonly filteredCourses = computed(() =>
    this.service.courses().filter(
      (course) =>
        course.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
        (!this.grade() || course.grade === this.grade()) &&
        (!this.statusFilter() || (course.status ?? 'DRAFT') === this.statusFilter()),
    ),
  );
  readonly pagedCourses = computed(() =>
    this.filteredCourses().slice(this.page() * this.pageSize, (this.page() + 1) * this.pageSize),
  );
  selected: AdminCourse | null = null;
  showForm = false;
  showDelete = false;
  saving = false;
  error = '';
  actionMessage = '';
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    subject: [''],
    grade: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    coverImage: [''],
    teacherId: [''],
    status: ['DRAFT' as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'],
  });

  gradeLabel(code: string): string {
    return findGrade(code)?.label ?? code;
  }

  statusLabel(status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | null): string {
    switch (status) {
      case 'PUBLISHED': return 'منشور';
      case 'ARCHIVED': return 'مؤرشف';
      case 'DRAFT':
      default: return 'مسودة';
    }
  }

  teacherName(teacherId?: number | null): string {
    if (!teacherId) return 'غير معين';
    const match = this.service.getTeacherById(teacherId);
    return match ? `${match.firstName} ${match.lastName}`.trim() : `معلم #${teacherId}`;
  }

  openForm(course: AdminCourse | null = null) {
    this.selected = course;
    this.error = '';
    this.form.reset(
      course
        ? {
            name: course.name,
            description: course.description,
            subject: course.subject ?? '',
            grade: course.grade,
            price: course.price,
            coverImage: course.coverImage ?? '',
            teacherId: course.teacherId ? String(course.teacherId) : '',
            status: course.status ?? 'DRAFT',
          }
        : {
            name: '',
            description: '',
            subject: '',
            grade: '',
            price: 0,
            coverImage: '',
            teacherId: '',
            status: 'DRAFT',
          },
    );
    this.showForm = true;
  }

  async save() {
    const f = this.form.getRawValue();
    if (
      this.form.invalid ||
      !f.name.trim() ||
      !f.description.trim() ||
      !this.years.includes(f.grade) ||
      !Number.isInteger(f.price)
    ) {
      this.error = 'يرجى إدخال بيانات كورس صحيحة وسعر بعدد صحيح.';
      return;
    }
    this.saving = true;
    this.error = '';
    this.actionMessage = '';
    const teacherId = f.teacherId ? Number(f.teacherId) : null;
    const baseData = {
      name: f.name.trim(),
      description: f.description.trim(),
      subject: f.subject.trim() || null,
      grade: f.grade,
      price: f.price,
      coverImage: f.coverImage.trim() || null,
      teacherId,
    };
    try {
      if (this.selected) {
        await this.service.updateCourse(this.selected.id, { ...baseData, status: f.status });
        this.actionMessage = `تم حفظ تعديلات الكورس «${baseData.name}».`;
      } else {
        await this.service.createCourse(baseData);
        this.actionMessage = `تم إنشاء مسودة الكورس «${baseData.name}».`;
      }
      this.page.set(0);
      this.showForm = false;
    } catch (error) {
      this.error = this.errorMessage(error, 'تعذر حفظ الكورس.');
    } finally {
      this.saving = false;
    }
  }

  async changeStatus(course: AdminCourse, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
    this.saving = true;
    this.error = '';
    this.actionMessage = '';
    try {
      await this.service.updateCourseStatus(course.id, status);
      this.actionMessage = `تم تحديث حالة «${course.name}» إلى ${this.statusLabel(status)}.`;
    } catch (error) {
      this.error = this.errorMessage(error, 'تعذر تحديث حالة نشر الكورس.');
    } finally {
      this.saving = false;
    }
  }

  openDelete(course: AdminCourse) {
    this.selected = course;
    this.error = '';
    this.showDelete = true;
  }

  async deleteCourse() {
    if (!this.selected) return;
    this.saving = true;
    this.error = '';
    try {
      await this.service.deleteCourse(this.selected.id);
      this.showDelete = false;
      this.page.set(0);
    } catch (error) {
      this.error = this.errorMessage(error, 'تعذر حذف الكورس. قد تكون له سجلات مرتبطة.');
    } finally {
      this.saving = false;
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    const value = error as { error?: { detail?: string; message?: string }; message?: string };
    return value?.error?.detail ?? value?.error?.message ?? value?.message ?? fallback;
  }
}
