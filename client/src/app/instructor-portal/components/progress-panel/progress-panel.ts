import { Component, effect, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroClockMicro,
  heroMagnifyingGlassMicro,
  heroUsersMicro,
} from '@ng-icons/heroicons/micro';
import { EngagementLevel } from '../../models/instructor-portal.model';
import { ApiEngagementLevel } from '../../services/instructor-analytics.service';
import { InstructorPortalService } from '../../services/instructor-portal.service';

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
  readonly courseSummaries = this.portalService.courseSummaries;
  readonly totalEnrollments = this.portalService.progressTotalEnrollments;
  readonly averageCompletion = this.portalService.averageCompletion;
  readonly averageScore = this.portalService.averageStudentScore;
  readonly atRiskCount = this.portalService.atRiskCount;
  readonly loading = this.portalService.progressLoading;
  readonly loadError = this.portalService.progressError;
  readonly page = this.portalService.progressPage;
  readonly totalPages = this.portalService.progressTotalPages;
  readonly totalFiltered = this.portalService.progressTotalFiltered;

  readonly searchQuery = signal('');
  readonly selectedCourseId = signal('all');
  readonly selectedEngagement = signal<'all' | EngagementLevel>('all');
  readonly requestedPage = signal(0);

  constructor() {
    effect(() => {
      const courseId = this.selectedCourseId();
      const search = this.searchQuery();
      const engagement = this.toApiEngagement(this.selectedEngagement());
      const page = this.requestedPage();
      this.portalService.loadStudentProgress({
        courseId: courseId === 'all' ? undefined : courseId,
        search,
        engagement,
        page,
        size: 20,
      });
    });
  }

  setSearch(value: string): void {
    this.requestedPage.set(0);
    this.searchQuery.set(value);
  }

  setCourseFilter(courseId: string): void {
    this.requestedPage.set(0);
    this.selectedCourseId.set(courseId);
  }

  setEngagementFilter(level: 'all' | EngagementLevel): void {
    this.requestedPage.set(0);
    this.selectedEngagement.set(level);
  }

  goToPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages()) return;
    this.requestedPage.set(nextPage);
  }

  refresh(): void {
    this.portalService.loadStudentProgress({
      courseId: this.selectedCourseId() === 'all' ? undefined : this.selectedCourseId(),
      search: this.searchQuery(),
      engagement: this.toApiEngagement(this.selectedEngagement()),
      page: this.requestedPage(),
      size: 20,
    });
  }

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

  engagementLabel(level: 'all' | EngagementLevel): string {
    switch (level) {
      case 'High':
        return 'مرتفع';
      case 'Moderate':
        return 'متوسط';
      case 'At Risk':
        return 'بحاجة لمتابعة';
      default:
        return 'الكل';
    }
  }

  private toApiEngagement(level: 'all' | EngagementLevel): ApiEngagementLevel | undefined {
    if (level === 'High') return 'HIGH';
    if (level === 'Moderate') return 'MODERATE';
    if (level === 'At Risk') return 'AT_RISK';
    return undefined;
  }
}
