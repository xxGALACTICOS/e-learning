import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass } from '@ng-icons/heroicons/outline';
import { AdminService } from '../../services/admin.service';
import { AdminTeacher } from '../../models/admin-teacher.model';

@Component({
  selector: 'app-admin-teachers',
  imports: [ReactiveFormsModule, DialogModule, NgIcon, DatePipe],
  viewProviders: [provideIcons({ heroPlus, heroPencilSquare, heroTrash, heroMagnifyingGlass })],
  templateUrl: './teachers.html',
})
export class Teachers {
  private readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  readonly teachers = this.adminService.teachers;
  readonly totalTeachers = this.adminService.totalTeachers;
  readonly search = signal('');
  readonly page = signal(0);
  showFormDialog = false;
  showDeleteDialog = false;
  selectedTeacher: AdminTeacher | null = null;
  error = '';

  readonly teacherForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    password: [''],
    confirmPassword: [''],
  });

  readonly filteredTeachers = computed(() => {
    const search = this.search().trim().toLowerCase();
    return this.teachers().filter(teacher =>
      (teacher.firstName + ' ' + teacher.lastName).toLowerCase().includes(search) ||
      teacher.email.toLowerCase().includes(search)
    );
  });

  readonly pagedTeachers = computed(() => this.filteredTeachers().slice(this.page() * 5, this.page() * 5 + 5));

  openAddDialog() {
    this.selectedTeacher = null;
    this.error = '';
    this.teacherForm.reset();
    this.showFormDialog = true;
  }

  openEditDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.error = '';
    this.teacherForm.reset({
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      email: teacher.email,
      phone: teacher.phone ?? '',
    });
    this.showFormDialog = true;
  }

  saveTeacher() {
    this.error = '';
    if (this.teacherForm.invalid) {
      this.teacherForm.markAllAsTouched();
      this.error = 'Please enter all required fields correctly.';
      return;
    }
    const form = this.teacherForm.getRawValue();
    const emailExists = this.teachers().some(teacher =>
      teacher.email.toLowerCase() === form.email.trim().toLowerCase() &&
      teacher.id !== this.selectedTeacher?.id
    );
    if (emailExists) {
      this.error = 'Email already exists.';
      return;
    }
    if (!this.selectedTeacher) {
      if (form.password.length < 8) {
        this.error = 'Password must be at least 8 characters.';
        return;
      }
      if (form.password !== form.confirmPassword) {
        this.error = 'Passwords do not match.';
        return;
      }
    }
    const teacher = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
    };
    if (!teacher.firstName || !teacher.lastName) {
      this.error = 'First name and last name are required.';
      return;
    }
    if (this.selectedTeacher) {
      this.adminService.updateTeacher(this.selectedTeacher.id, teacher);
    } else {
      this.adminService.addTeacher(teacher);
    }
    this.teacherForm.reset();
    this.showFormDialog = false;
  }

  openDeleteDialog(teacher: AdminTeacher) {
    this.selectedTeacher = teacher;
    this.showDeleteDialog = true;
  }

  deleteTeacher() {
    if (this.selectedTeacher) {
      this.adminService.deleteTeacher(this.selectedTeacher.id);
    }
    this.showDeleteDialog = false;
    this.page.set(0);
    this.selectedTeacher = null;
  }
}
