import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroAcademicCapMicro,
  heroArrowTopRightOnSquareMicro,
  heroBookOpenMicro,
  heroChartBarMicro,
  heroClipboardDocumentCheckMicro,
  heroMagnifyingGlassMicro,
  heroPlusCircleMicro,
  heroSquares2x2Micro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { InstructorSection } from '../../models/instructor-portal.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-studio-topbar',
  imports: [RouterLink, NgIcon],
  viewProviders: [
    provideIcons({
      heroAcademicCapMicro,
      heroArrowTopRightOnSquareMicro,
      heroBookOpenMicro,
      heroChartBarMicro,
      heroClipboardDocumentCheckMicro,
      heroMagnifyingGlassMicro,
      heroPlusCircleMicro,
      heroSquares2x2Micro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './studio-topbar.html',
})
export class StudioTopbar {
  private readonly portalService = inject(InstructorPortalService);
  private readonly router = inject(Router);

  readonly activeSection = input<InstructorSection>('studio');
  readonly showQuickCreate = input(true);
  readonly quickCreateClicked = output<void>();

  readonly searchQuery = signal('');
  readonly searchFocused = signal(false);

  readonly instructor = this.portalService.instructor;
  readonly pendingCount = this.portalService.pendingSubmissionsCount;

  readonly initials = computed(() => {
    const parts = this.instructor().name.replace(/^Dr\.\s+/i, '').split(/\s+/);
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  });

  readonly searchResults = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return { grades: [], courses: [] };

    const grades = this.portalService
      .grades()
      .filter(
        (grade) =>
          grade.label.toLowerCase().includes(query) || grade.code.toLowerCase().includes(query),
      )
      .slice(0, 3);

    const courses = this.portalService
      .courses()
      .filter(
        (course) =>
          course.title.toLowerCase().includes(query) ||
          course.subject.toLowerCase().includes(query) ||
          (course.code ?? '').toLowerCase().includes(query) ||
          course.year.toLowerCase().includes(query),
      )
      .slice(0, 5)
      .map((course) => ({ course }));

    return { grades, courses };
  });

  navigateToGrade(gradeId: string): void {
    this.searchQuery.set('');
    this.searchFocused.set(false);
    void this.router.navigate(['/instructor-portal', 'courses', 'grade', gradeId]);
  }

  navigateToCourse(courseId: string): void {
    this.searchQuery.set('');
    this.searchFocused.set(false);
    void this.router.navigate(['/instructor-portal', 'courses', courseId]);
  }

  onSearchBlur(): void {
    setTimeout(() => this.searchFocused.set(false), 160);
  }
}
