import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroBookOpen, heroPlus, heroTrash, heroMagnifyingGlass, heroFolder, heroArrowDownTray } from '@ng-icons/heroicons/outline';
import { CourseService } from '../../../courses/services/course.service';
import { InstructorPortalService } from '../../../instructor-portal/services/instructor-portal.service';
import { ACADEMIC_YEARS } from '../../../data/mock-data';

@Component({
  selector: 'app-admin-courses',
  imports: [CommonModule, NgIcon],
  viewProviders: [provideIcons({ heroBookOpen, heroPlus, heroTrash, heroMagnifyingGlass, heroFolder, heroArrowDownTray })],
  templateUrl: './courses.html',
})
export class Courses implements OnInit {
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly portal = inject(InstructorPortalService);

  readonly years = ACADEMIC_YEARS;
  readonly selectedYear = signal<string | null>(null);
  readonly search = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly deletingId = signal<string | null>(null);

  readonly courses = computed(() => (this.portal.coursesError() ? [] : this.courseService.courses())
    .filter(course => !this.selectedYear() || course.year === this.selectedYear())
    .filter(course => course.title.toLowerCase().includes(this.search().trim().toLowerCase())));

  ngOnInit(): void {
    this.loading.set(true);
    void this.portal.loadInstructorCourses().finally(() => {
      this.loading.set(false);
      this.error.set(this.portal.coursesError());
    });
  }

  createCourse(): void {
    if (!this.selectedYear()) return;
    void this.router.navigate(['/admin', 'courses', 'new'], { queryParams: { year: this.selectedYear() ?? '3rd Secondary' } });
  }

  openStudio(courseId: string, sectionId?: string, action?: 'new-section' | 'import-sections'): void {
    void this.router.navigate(['/admin', 'courses', courseId, 'studio'], {
      queryParams: { ...(sectionId ? { section: sectionId } : {}), ...(action ? { action } : {}) },
    });
  }

  openNewCourse(): void {
    if (!this.selectedYear()) return;
    void this.router.navigate(['/admin', 'courses', 'new'], { queryParams: { year: this.selectedYear() } });
  }

  async deleteCourse(courseId: string, title: string): Promise<void> {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    this.deletingId.set(courseId);
    this.error.set(null);
    try {
      await this.portal.deleteCourse(courseId);
    } catch {
      this.error.set('Could not delete this course. It may still have enrolled students or related records.');
    } finally {
      this.deletingId.set(null);
    }
  }

  clearYear(): void {
    this.selectedYear.set(null);
    this.search.set('');
  }
}
