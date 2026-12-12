import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass } from '@ng-icons/heroicons/outline';
import { AdminService } from '../../services/admin.service';
import { AdminStudent } from '../../models/admin-student.model';

@Component({
  selector: 'app-admin-students',
  imports: [ReactiveFormsModule, DialogModule, NgIcon, DatePipe],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass })],
  templateUrl: './students.html',
})
export class Students {
  readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);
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
  readonly years = ['SEC_1', 'SEC_2', 'SEC_3'];
  readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: ['', Validators.required],
    year: ['', Validators.required],
  });
  readonly enrollForm = this.fb.nonNullable.group({
    courseId: ['', Validators.required],

  });
  readonly filteredStudents = computed(() => this.adminService.students().filter(s =>
    ((s.firstName + ' ' + s.lastName).toLowerCase().includes(this.search().trim().toLowerCase()) ||
      s.phone.includes(this.search().trim())) && (!this.year() || s.year === this.year())
  ));
  readonly pagedStudents = computed(() => this.filteredStudents().slice(this.page()*5, this.page()*5+5));
  readonly enrolled = computed(() => this.adminService.getStudentCourses(this.selected()?.id ?? -1));
  readonly availableCourses = computed(() => this.adminService.courses().filter(c =>
    !this.enrolled().some(e => e.courseId === c.id)
  ));
  openEdit(s: AdminStudent) {
    this.selected.set(s);
    this.form.reset({firstName:s.firstName,lastName:s.lastName,phone:s.phone,year:s.year});
    this.error = '';
    this.showEdit = true;
  }
  saveStudent() {
    const s = this.selected();
    const f = this.form.getRawValue();
    const data = {...f, firstName:f.firstName.trim(), lastName:f.lastName.trim(), phone:f.phone.trim()};
    if (!s || this.form.invalid || !data.firstName || !data.lastName || !data.phone || !this.years.includes(data.year)) {
      this.error = 'Please enter all required fields correctly.'; return;
    }
    if (this.adminService.students().some(x => x.id !== s.id && x.phone === data.phone)) {
      this.error = 'Phone already exists.'; return;
    }
    this.adminService.updateStudent(s.id, data);
    this.page.set(0);
    this.showEdit = false;
  }
  openDelete(s: AdminStudent) { this.selected.set(s); this.showDelete = true; }
  deleteStudent() {
    const s = this.selected();
    if (s) this.adminService.deleteStudent(s.id);
    this.page.set(0);
    this.showDelete = false;
  }
  openCourses(s: AdminStudent) {
    this.selected.set(s); this.adding = false; this.enrollError = '';
    this.enrollForm.reset(); this.showCourses = true;
  }
  enrollStudent() {
    const s = this.selected();
    if (!s || this.enrollForm.invalid) { this.enrollError = 'Select a course.'; return; }
    const {courseId} = this.enrollForm.getRawValue();
    this.enrollError = this.adminService.enrollStudent(s.id, courseId);
    if (!this.enrollError) { this.adding = false; this.enrollForm.reset(); }
  }
}
