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
    { label: 'Total Students', value: this.adminService.totalStudents(), icon: 'heroAcademicCap' },
    { label: 'Total Teachers', value: this.adminService.totalTeachers(), icon: 'heroUsers' },
    { label: 'Total Courses', value: this.adminService.totalCourses(), icon: 'heroBookOpen' },
    { label: 'Pending Teachers', value: this.adminService.stats()?.pendingTeachers ?? 0, icon: 'heroUsers' },
  ]);

  readonly recentStudents = computed(() =>
    this.adminService.students().slice(0, 5)
  );

  readonly recentTeachers = computed(() =>
    this.adminService.teachers().slice(0, 5)
  );
}
