import { Component, computed, inject, signal } from '@angular/core';
import { findGrade } from '../../../courses/catalog';
import { AdminService } from '../../services/admin.service';

@Component({
  selector: 'app-admin-students',
  templateUrl: './students.html',
})
export class Students {
  readonly adminService = inject(AdminService);
  readonly search = signal('');
  readonly year = signal('');
  readonly page = signal(0);
  readonly years = ['PREP_1', 'PREP_2', 'PREP_3', 'SEC_1', 'SEC_2', 'SEC_3'];
  readonly filteredStudents = computed(() => this.adminService.students().filter(student =>
    ((student.firstName + ' ' + student.lastName).toLowerCase().includes(this.search().trim().toLowerCase()) ||
      student.phone.includes(this.search().trim())) &&
    (!this.year() || student.year === this.year())
  ));
  readonly pagedStudents = computed(() => this.filteredStudents().slice(this.page() * 10, this.page() * 10 + 10));

  yearLabel(code: string): string {
    return findGrade(code)?.label ?? code;
  }
}
