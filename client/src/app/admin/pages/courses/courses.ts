import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass, heroBookOpen } from '@ng-icons/heroicons/outline';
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
  readonly page = signal(0);
  readonly pageSize = 8;
  readonly years = ['SEC_1', 'SEC_2', 'SEC_3'];
  readonly filteredCourses = computed(() => this.service.courses().filter(course =>
    course.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
    (!this.grade() || course.grade === this.grade())
  ));
  readonly pagedCourses = computed(() => this.filteredCourses().slice(this.page() * this.pageSize, (this.page() + 1) * this.pageSize));
  selected: AdminCourse | null = null;
  showForm = false;
  showDelete = false;
  saving = false;
  error = '';
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    subject: [''],
    grade: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    coverImage: [''],
  });

  openForm(course: AdminCourse | null = null) {
    this.selected = course;
    this.error = '';
    this.form.reset(course
      ? { name: course.name, description: course.description, subject: course.subject ?? '', grade: course.grade, price: course.price, coverImage: course.coverImage ?? '' }
      : { name: '', description: '', subject: '', grade: '', price: 0, coverImage: '' });
    this.showForm = true;
  }

  async save() {
    const f = this.form.getRawValue();
    if (this.form.invalid || !f.name.trim() || !f.description.trim() || !this.years.includes(f.grade) || !Number.isInteger(f.price)) {
      this.error = 'Please enter valid course details and a whole-number price.';
      return;
    }
    this.saving = true;
    this.error = '';
    const data = { ...f, name: f.name.trim(), description: f.description.trim(), subject: f.subject.trim() || null, coverImage: f.coverImage.trim() || null };
    try {
      if (this.selected) await this.service.updateCourse(this.selected.id, data);
      else await this.service.createCourse(data);
      this.page.set(0);
      this.showForm = false;
    } catch (error) {
      this.error = this.errorMessage(error, 'Could not save course.');
    } finally { this.saving = false; }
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
      this.error = this.errorMessage(error, 'Could not delete course. It may have related records.');
    } finally { this.saving = false; }
  }

  private errorMessage(error: unknown, fallback: string): string {
    const value = error as { error?: { message?: string }; message?: string };
    return value?.error?.message ?? value?.message ?? fallback;
  }
}
