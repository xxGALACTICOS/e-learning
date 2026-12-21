import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

interface PublicCatalogStats {
  enrolledStudents: number;
  approvedTeachers: number;
  publishedCourses: number;
}

interface StatItem {
  value: number;
  label: string;
}

@Component({
  imports: [],
  selector: 'app-stats-section',
  templateUrl: './stats-section.html',
})
export class StatsSection {
  private readonly http = inject(HttpClient);

  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly stats = signal<StatItem[]>([]);

  readonly displayValues = computed(() =>
    this.stats().map((item) => item.value.toLocaleString('en-US')),
  );

  constructor() {
    this.http.get<PublicCatalogStats>('/api/v1/catalog/stats').subscribe({
      next: (data) => {
        this.stats.set([
          { value: data.enrolledStudents, label: 'طالب مسجل' },
          { value: data.approvedTeachers, label: 'معلم معتمد' },
          { value: data.publishedCourses, label: 'كورس منشور' },
        ]);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }
}
