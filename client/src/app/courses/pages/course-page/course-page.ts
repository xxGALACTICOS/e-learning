import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { ApiCourseWithLessons } from '../../api/course-api.models';
import { CourseApiService } from '../../api/course-api.service';
import { ApiCourseProgress, StudentLearningService } from '../../api/student-learning.service';
import { findGrade } from '../../catalog';
import { CourseSection } from '../../components/course-section/course-section';
import { EnrollDialog } from '../../components/enroll-dialog/enroll-dialog';
import { toCurriculum } from '../../curriculum';

export type CoursePageStatus = 'loading' | 'ready' | 'not-found' | 'error';

@Component({
  imports: [RouterLink, CourseSection, EnrollDialog, DecimalPipe],
  selector: 'app-course-page',
  styleUrl: './course-page.css',
  templateUrl: './course-page.html',
})
export class CoursePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(CourseApiService);
  private readonly learning = inject(StudentLearningService);
  private readonly title = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  readonly user = inject(AuthService).user;

  private readonly retry$ = new Subject<void>();
  private readonly enrollmentRefresh$ = new Subject<void>();
  private readonly courseId$ = this.route.paramMap.pipe(map((params) => params.get('courseID') ?? ''));

  readonly status = signal<CoursePageStatus>('loading');
  readonly course = signal<ApiCourseWithLessons | null>(null);

  private readonly enrolledOnServer = toSignal(
    combineLatest([
      this.courseId$,
      toObservable(this.user),
      this.enrollmentRefresh$.pipe(startWith(undefined)),
    ]).pipe(
      switchMap(([id, user]) =>
        id && user?.role === 'STUDENT'
          ? this.learning.isEnrolled(id).pipe(catchError(() => of(false)))
          : of(false),
      ),
    ),
    { initialValue: false },
  );

  readonly enrolled = computed(() => this.enrolledOnServer());
  readonly courseProgress = toSignal(
    combineLatest([
      this.courseId$,
      toObservable(this.enrolled),
      toObservable(this.user),
      toObservable(this.learning.activityVersion),
    ]).pipe(
      switchMap(([id, enrolled, user]) =>
        id && enrolled && user?.role === 'STUDENT'
          ? this.learning.getCourseProgress(id).pipe(catchError(() => of(null)))
          : of(null),
      ),
    ),
    { initialValue: null as ApiCourseProgress | null },
  );
  readonly completedLessonIds = computed<ReadonlySet<string>>(
    () => new Set(this.courseProgress()?.completedLessonIds ?? []),
  );
  readonly progressPercent = computed(() => Math.round(this.courseProgress()?.percentage ?? 0));
  readonly isStaff = computed(() => {
    const role = this.user()?.role;
    return role === 'TEACHER' || role === 'ADMIN';
  });
  readonly canAccessLessons = computed(() => this.enrolled() || this.isStaff());
  readonly sections = computed(() => {
    const current = this.course();
    return current ? toCurriculum(current.lessons ?? [], current.sections) : [];
  });
  readonly resumeLesson = computed(() => {
    const ordered = this.sections().flatMap((section) => section.lessons);
    if (!ordered.length) return null;
    const completed = this.completedLessonIds();
    return ordered.find((lesson) => !completed.has(lesson.id)) ?? ordered[0];
  });
  readonly resumeCtaLabel = computed(() => {
    const progress = this.courseProgress();
    if (!progress || progress.completedLessons === 0) return 'ابدأ التعلم';
    if (progress.totalLessons > 0 && progress.completedLessons >= progress.totalLessons) {
      return 'مراجعة الكورس';
    }
    return 'متابعة التعلم';
  });
  readonly grade = computed(() => findGrade(this.course()?.grade));
  readonly showDialog = signal(false);

  constructor() {
    combineLatest([this.courseId$, this.retry$.pipe(startWith(undefined))])
      .pipe(
        switchMap(([id]) => {
          this.status.set('loading');
          this.course.set(null);
          if (!id) {
            this.status.set('not-found');
            return of(null);
          }
          return this.api.getPublicCourse(id).pipe(
            catchError((err: unknown) => {
              const notFound = err instanceof HttpErrorResponse && err.status === 404;
              this.status.set(notFound ? 'not-found' : 'error');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((course) => {
        if (!course) return;
        this.course.set(course);
        this.status.set('ready');
        this.title.setTitle(`${course.name} · corex64`);
      });
  }

  retry(): void {
    this.retry$.next();
  }

  enroll(): void {
    if (!this.user()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.showDialog.set(true);
  }

  onEnrolled(): void {
    this.showDialog.set(false);
    this.enrollmentRefresh$.next();
  }
}
