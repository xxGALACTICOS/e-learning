import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroClockMicro,
  heroMagnifyingGlassMicro,
  heroUsersMicro,
} from '@ng-icons/heroicons/micro';
import { EngagementLevel } from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

interface CourseEngagementSummary {
  courseId: string;
  courseTitle: string;
  studentCount: number;
  averageCompletion: number;
  averageScore: number;
}

@Component({
  selector: 'app-portal-progress-panel',
  imports: [NgIcon],
  viewProviders: [
    provideIcons({
      heroClockMicro,
      heroMagnifyingGlassMicro,
      heroUsersMicro,
    }),
  ],
  templateUrl: './progress-panel.html',
})
export class PortalProgressPanel {
  private readonly portalService = inject(InstructorPortalService);

  readonly courses = this.portalService.courses;
  readonly progressRows = this.portalService.studentProgress;
  readonly averageCompletion = this.portalService.averageCompletion;
  readonly averageScore = this.portalService.averageStudentScore;
  readonly atRiskCount = this.portalService.atRiskCount;

  readonly searchQuery = signal('');
  readonly selectedCourseId = signal('all');
  readonly selectedEngagement = signal<'all' | EngagementLevel>('all');

  readonly courseSummaries = computed<CourseEngagementSummary[]>(() => {
    const rows = this.progressRows();
    const byCourse = new Map<string, typeof rows>();

    for (const row of rows) {
      const group = byCourse.get(row.courseId) ?? [];
      group.push(row);
      byCourse.set(row.courseId, group);
    }

    return Array.from(byCourse.entries()).map(([courseId, group]) => ({
      courseId,
      courseTitle: group[0].courseTitle,
      studentCount: group.length,
      averageCompletion: Math.round(
        group.reduce((sum, item) => sum + item.completionPercent, 0) / group.length,
      ),
      averageScore: Math.round(
        group.reduce((sum, item) => sum + item.averageScore, 0) / group.length,
      ),
    }));
  });

  readonly filteredRows = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const courseId = this.selectedCourseId();
    const engagement = this.selectedEngagement();

    return this.progressRows().filter((row) => {
      const matchesCourse = courseId === 'all' || row.courseId === courseId;
      const matchesEngagement = engagement === 'all' || row.engagement === engagement;
      const matchesQuery =
        !query ||
        row.studentName.toLowerCase().includes(query) ||
        row.courseTitle.toLowerCase().includes(query);

      return matchesCourse && matchesEngagement && matchesQuery;
    });
  });

  engagementBadgeClass(level: EngagementLevel): string {
    switch (level) {
      case 'High':
        return 'bg-emerald-50 text-emerald-600';
      case 'Moderate':
        return 'bg-[#f5f7ff] text-[#4378ea]';
      default:
        return 'bg-red-50 text-red-600';
    }
  }
}
