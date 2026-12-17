import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, startWith, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { ApiCourseWithLessons } from '../../api/course-api.models';
import { CourseApiService } from '../../api/course-api.service';
import { StudentLearningService } from '../../api/student-learning.service';
import { findGrade } from '../../catalog';
import { CourseSection } from '../../components/course-section/course-section';
import { EnrollDialog } from '../../components/enroll-dialog/enroll-dialog';
import { toCurriculum } from '../../curriculum';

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
  readonly user = inject(AuthService).user;

  private readonly courseId$ = this.route.paramMap.pipe(map((params) => params.get('courseID') ?? ''));

  /** undefined while loading, null when the course can't be loaded. */
  readonly course = toSignal(
    this.courseId$.pipe(
      switchMap((id) =>
        id
          ? this.api.getPublicCourse(id).pipe(
              tap((course) => this.title.setTitle(`${course.name} · Edumate`)),
              catchError(() => of(null)),
              startWith(undefined),
            )
          : of(null),
      ),
    ),
    { initialValue: undefined as ApiCourseWithLessons | null | undefined },
  );

  private readonly justEnrolled = signal('');
  private readonly enrolledOnServer = toSignal(
    combineLatest([this.courseId$, toObservable(this.user)]).pipe(
      switchMap(([id, user]) =>
        id && user?.role === 'STUDENT'
          ? this.learning.isEnrolled(id).pipe(catchError(() => of(false)))
          : of(false),
      ),
    ),
    { initialValue: false },
  );

  readonly enrolled = computed(
    () => this.enrolledOnServer() || (!!this.course() && this.justEnrolled() === this.course()!.id),
  );
  readonly sections = computed(() => toCurriculum(this.course()?.lessons ?? []));
  readonly grade = computed(() => findGrade(this.course()?.grade));
  readonly showDialog = signal(false);

  enroll(): void {
    if (!this.user()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.showDialog.set(true);
  }

  onEnrolled(): void {
    this.justEnrolled.set(this.course()?.id ?? '');
    this.showDialog.set(false);
  }
}
