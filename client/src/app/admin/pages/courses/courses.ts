import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass, heroBookOpen } from '@ng-icons/heroicons/outline';
import { AdminService } from '../../services/admin.service';
import { AdminCourse } from '../../models/admin-course.model';

@Component({
  selector: 'app-admin-courses',
  imports: [ReactiveFormsModule, DialogModule, NgIcon],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass, heroBookOpen })],
  templateUrl: './courses.html',
})
export class Courses {
  private readonly service = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  readonly search = signal('');
  readonly grade = signal('');
  readonly page = signal(0);
  readonly pageSize = 4;
  readonly years = ['SEC_1', 'SEC_2', 'SEC_3'];
  readonly filteredCourses = computed(() => this.service.courses().filter(course =>
    course.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
    (!this.grade() || course.grade === this.grade())
  ));
  readonly pagedCourses = computed(() => this.filteredCourses().slice(this.page() * this.pageSize, (this.page() + 1) * this.pageSize));
  selected: AdminCourse | null = null;
  showForm = false;
  showDelete = false;
  error = '';
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    grade: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    coverImage: [''],
  });

  openForm(course: AdminCourse | null = null) {
    this.selected = course;
    this.error = '';
    this.form.reset(course ? { ...course, coverImage: course.coverImage ?? '' } : undefined);
    this.showForm = true;
  }

  save() {
    const f = this.form.getRawValue();
    if (this.form.invalid || !f.name.trim() || !f.description.trim() || !this.years.includes(f.grade) || !Number.isInteger(f.price)) {
      this.error = 'Please enter valid course details and a whole-number price.';
      return;
    }
    const data = { ...f, name: f.name.trim(), description: f.description.trim(), coverImage: f.coverImage.trim() || null };
    if (this.selected) this.service.updateCourse(this.selected.id, data);
    else this.service.addCourse(data);
    this.page.set(0);
    this.showForm = false;
  }

  openDelete(course: AdminCourse) {
    this.selected = course;
    this.error = '';
    this.showDelete = true;
  }

  deleteCourse() {
    if (!this.selected) return;
    this.error = this.service.deleteCourse(this.selected.id);
    if (!this.error) { this.showDelete = false; this.page.set(0); }
  }
}
