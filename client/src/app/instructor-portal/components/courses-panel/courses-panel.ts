import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Course } from '../../../courses/models/course.model';
import { InstructorCourseStore } from '../../../courses/api/instructor-course.store';
import { ACADEMIC_YEARS } from '../../../shared/config/app-ui.config';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  selector: 'app-courses-panel',
  imports: [RouterLink],
  templateUrl: './courses-panel.html',
})
export class CoursesPanel {
  readonly courseStore = inject(InstructorCourseStore);
  private readonly router = inject(Router);
  private readonly portalService = inject(InstructorPortalService);

  readonly gradeId = input<string | null>(null);

  readonly courses = this.portalService.courses;
  readonly gradeCards = computed(() => this.portalService.grades().filter((grade) => grade.courseCount > 0));
  readonly showGradeCreator = signal(false);
  readonly selectedNewGrade = signal('الثالث الثانوي');
  readonly totalLessons = computed(() => this.gradeCards().reduce((sum, grade) => sum + grade.lessonCount, 0));
  readonly totalCourses = computed(() => this.gradeCards().reduce((sum, grade) => sum + grade.courseCount, 0));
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

  constructor() {
    this.courseStore.loadCourses();
  }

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

  openGradeCreator(): void {
    const first = this.years()[0] ?? 'الثالث الثانوي';
    this.selectedNewGrade.set(first);
    this.showGradeCreator.set(true);
  }

  createGradeWorkspace(): void {
    const year = this.selectedNewGrade();
    this.showGradeCreator.set(false);
    void this.router.navigate(['/instructor-portal', 'courses', 'new'], { queryParams: { year } });
  }

  clearFilters(): void {
    this.selectedYear.set('');
    this.selectedStatus.set('All');
  }

  deleteCourse(course: Course): void {
    if (!window.confirm(`هل أنت متأكد من حذف الكورس «${course.title}» وجميع محتوياته؟`)) return;

    this.courseStore.deleteCourse(course.id).subscribe({
      next: () => this.notify(`تم حذف الكورس «${course.title}».`),
      error: () => this.notify(this.courseStore.error() ?? 'تعذر حذف هذا الكورس.'),
    });
  }

  statusLabel(status?: string | null): string {
    switch (status) {
      case 'Draft':
        return 'مسودة';
      case 'Archived':
        return 'مؤرشف';
      case 'Published':
      default:
        return 'منشور';
    }
  }

  stageLabel(stage: string): string {
    if (stage === 'Preparatory') return 'المرحلة الإعدادية';
    if (stage === 'Secondary') return 'المرحلة الثانوية';
    return stage;
  }

  countCourseLectures(course: Course): number {
    return course.sections.reduce((sum, sec) => sum + sec.lectures.length, 0);
  }

  private notify(message: string): void {
    this.statusMessage.set(message);
  }
}
