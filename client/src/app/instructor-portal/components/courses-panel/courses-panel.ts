import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroPencilSquareMicro, heroTrashMicro, heroXMarkMicro } from '@ng-icons/heroicons/micro';
import { Course } from '../../../courses/models/course.model';
import { CourseService } from '../../../courses/services/course.service';
import { ACADEMIC_YEARS } from '../../../data/mock-data';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-courses-panel',
  imports: [RouterLink, NgIcon],
  viewProviders: [
    provideIcons({
      heroPencilSquareMicro,
      heroTrashMicro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './courses-panel.html',
})
export class CoursesPanel {
  private readonly courseService = inject(CourseService);
  private readonly portalService = inject(InstructorPortalService);

  readonly gradeId = input<string | null>(null);

  readonly courses = this.courseService.courses;
  readonly visibleCourses = computed(() => {
    const id = this.gradeId();
    if (!id) return this.courses();
    const grade = this.portalService.getGradeById(id);
    return grade ? this.courses().filter((course) => course.year === grade.label) : this.courses();
  });
  readonly routeYear = computed(() => {
    const id = this.gradeId();
    return id ? (this.portalService.getGradeById(id)?.label ?? '') : '';
  });
  readonly selectedYear = signal('');
  readonly selectedStatus = signal<'All' | 'Published' | 'Draft' | 'Archived'>('All');
  readonly filteredCourses = computed(() => {
    const year = this.gradeId() ? '' : this.selectedYear();
    const status = this.selectedStatus();

    return this.visibleCourses().filter(
      (course) =>
        (!year || course.year === year) &&
        (status === 'All' || (course.status ?? 'Published') === status),
    );
  });
  readonly years = computed(() => [
    ...new Set([...ACADEMIC_YEARS, ...this.portalService.grades().map((grade) => grade.label)]),
  ]);
  readonly statusMessage = signal<string | null>(null);

  updateYearFilter(event: Event): void {
    const year = (event.target as HTMLSelectElement).value;
    if (year === '' || this.years().includes(year)) this.selectedYear.set(year);
  }

  updateStatusFilter(event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    if (status === 'All' || status === 'Published' || status === 'Draft' || status === 'Archived') {
      this.selectedStatus.set(status);
    }
  }

  clearFilters(): void {
    this.selectedYear.set('');
    this.selectedStatus.set('All');
  }

  async deleteCourse(course: Course): Promise<void> {
    if (!window.confirm(`Delete "${course.title}" and all of its content?`)) return;

    try {
      await this.portalService.deleteCourse(course.id);
      this.notify(`Removed "${course.title}".`);
    } catch {
      this.notify(`Could not delete "${course.title}". Please try again.`);
    }
  }

  countCourseLectures(course: Course): number {
    return course.sections.reduce((sum, sec) => sum + sec.lectures.length, 0);
  }

  private notify(message: string): void {
    this.statusMessage.set(message);
  }
}
