import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { CourseApiService } from '../../api/course-api.service';
import { ApiCourse } from '../../api/course-api.models';
import { findGrade, GradeInfo } from '../../catalog';
import { CourseCard } from '../../components/course-card/course-card';

@Component({
  selector: 'app-grade-page',
  imports: [RouterLink, CourseCard],
  templateUrl: './grade-page.html',
})
export class GradePage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CourseApiService);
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
    this.route.paramMap.subscribe((params) => this.load(params.get('grade') ?? ''));
  }

  private load(gradeId: string): void {
    this.loading.set(true);
    this.failed.set(false);
    this.courses.set([]);
    this.grade.set(findGrade(gradeId));
    if (!gradeId || !this.grade()) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }

    this.api.listPublicCourses({ grade: gradeId, page: 0, size: 100 }).pipe(
      switchMap((first) => {
        const remaining = Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) =>
          this.api.listPublicCourses({ grade: gradeId, page: index + 1, size: 100 }),
        );
        return remaining.length
          ? forkJoin(remaining).pipe(map((pages) => [first, ...pages].flatMap((page) => page.content)))
          : of(first.content);
      }),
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
