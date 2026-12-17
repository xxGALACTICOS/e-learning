import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CourseApiService } from '../../api/course-api.service';
import { ApiCourse } from '../../api/course-api.models';
import { findGrade, GradeInfo, listAllPublicCourses } from '../../catalog';
import { CourseCard } from '../../components/course-card/course-card';

@Component({
  selector: 'app-grade-page',
  imports: [RouterLink, CourseCard],
  templateUrl: './grade-page.html',
})
export class GradePage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CourseApiService);
  private readonly destroyRef = inject(DestroyRef);
  private currentGradeId = '';

  readonly grade = signal<GradeInfo | undefined>(undefined);
  readonly courses = signal<ApiCourse[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly search = signal('');
  readonly visibleCourses = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.courses().filter((course) =>
      !query || [course.name, course.description, course.subject ?? '']
        .some((value) => value.toLocaleLowerCase().includes(query)),
    );
  });

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => this.load(params.get('grade') ?? ''));
  }

  retry(): void {
    this.load(this.currentGradeId);
  }

  private load(gradeId: string): void {
    this.currentGradeId = gradeId;
    this.loading.set(true);
    this.failed.set(false);
    this.courses.set([]);
    this.grade.set(findGrade(gradeId));
    if (!gradeId || !this.grade()) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }

    listAllPublicCourses(this.api, gradeId).pipe(
      catchError(() => {
        this.failed.set(true);
        return of([]);
      }),
    ).subscribe((courses) => {
      this.courses.set(courses);
      this.loading.set(false);
    });
  }
}
