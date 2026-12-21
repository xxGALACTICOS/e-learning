import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudentHomeworkRow } from '../../models/profile.model';

@Component({
  selector: 'app-homeworks-panel',
  imports: [RouterLink],
  templateUrl: './homeworks-panel.html',
})
export class HomeworksPanel {
  readonly homeworks = input.required<StudentHomeworkRow[]>();

  readonly statusFilter = signal<'ALL' | 'SUBMITTED' | 'GRADED'>('ALL');
  readonly courseFilter = signal<string>('all');

  readonly courseOptions = computed(() => {
    const map = new Map<string, string>();
    for (const row of this.homeworks()) {
      if (!map.has(row.courseId)) {
        map.set(row.courseId, row.courseName);
      }
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  });

  readonly gradedCount = computed(
    () => this.homeworks().filter((h) => h.status === 'GRADED').length,
  );
  readonly pendingCount = computed(
    () => this.homeworks().filter((h) => h.status === 'SUBMITTED').length,
  );
  readonly averagePercent = computed<number | null>(() => {
    const graded = this.homeworks().filter((h) => h.percent !== null);
    if (!graded.length) return null;
    const sum = graded.reduce((acc, row) => acc + (row.percent ?? 0), 0);
    return Math.round(sum / graded.length);
  });

  readonly filteredHomeworks = computed(() => {
    const status = this.statusFilter();
    const courseId = this.courseFilter();
    return this.homeworks().filter((row) => {
      const matchesStatus = status === 'ALL' || row.status === status;
      const matchesCourse = courseId === 'all' || row.courseId === courseId;
      return matchesStatus && matchesCourse;
    });
  });
}
