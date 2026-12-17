import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroAcademicCap, heroUsers, heroBookOpen } from '@ng-icons/heroicons/outline';
import { AdminService } from '../../services/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroAcademicCap, heroUsers, heroBookOpen })],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly adminService = inject(AdminService);

  readonly stats = computed(() => [
    { label: 'إجمالي الطلاب', value: this.adminService.totalStudents(), icon: 'heroAcademicCap' },
    { label: 'إجمالي المعلمين', value: this.adminService.totalTeachers(), icon: 'heroUsers' },
    { label: 'إجمالي الكورسات', value: this.adminService.totalCourses(), icon: 'heroBookOpen' },
    { label: 'معلمون قيد المراجعة', value: this.adminService.stats()?.pendingTeachers ?? 0, icon: 'heroUsers' },
  ]);

  readonly recentStudents = computed(() =>
    this.adminService.students().slice(0, 5)
  );

  readonly recentTeachers = computed(() =>
    this.adminService.teachers().slice(0, 5)
  );
}
