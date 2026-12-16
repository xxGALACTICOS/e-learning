import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroAcademicCap, heroUsers, heroBookOpen } from '@ng-icons/heroicons/outline';
import {
  AdminApiService,
  ApiAdminStats,
  ApiAdminStudent,
  ApiAdminTeacher,
} from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroAcademicCap, heroUsers, heroBookOpen })],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly apiStats = signal<ApiAdminStats | null>(null);
  readonly students = signal<ApiAdminStudent[]>([]);
  readonly teachers = signal<ApiAdminTeacher[]>([]);

  readonly stats = computed(() => {
    const stats = this.apiStats();
    return [
      { label: 'Total Students', value: stats?.totalStudents ?? 0, icon: 'heroAcademicCap' },
      { label: 'Total Teachers', value: stats?.totalTeachers ?? 0, icon: 'heroUsers' },
      { label: 'Total Courses', value: stats?.totalCourses ?? 0, icon: 'heroBookOpen' },
    ];
  });

  readonly recentStudents = computed(() => this.students().slice(0, 5));
  readonly recentTeachers = computed(() => this.teachers().slice(0, 5));

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [stats, students, teachers] = await Promise.all([
        this.adminApi.getStats(),
        this.adminApi.listStudents(),
        this.adminApi.listTeachers(),
      ]);
      this.apiStats.set(stats);
      this.students.set(students);
      this.teachers.set(teachers);
    } catch {
      this.error.set(
        'Could not load dashboard data from the server. Check your connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }
}
