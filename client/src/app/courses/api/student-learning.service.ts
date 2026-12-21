import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';
import { ApiGrade } from './course-api.models';

export interface ApiEnrollment {
  id: number;
  courseId: string;
  courseName?: string;
  coverImage?: string | null;
  grade?: ApiGrade;
  enrolledAt?: string;
}

export interface ApiQuiz {
  lessonId: string;
  questions: { question: string; choices: string[]; imageUrl: string | null }[];
}

export interface ApiQuizResult {
  id?: number;
  lessonId?: string;
  score: number;
  totalQuestions: number;
  submittedAt?: string;
}

export interface ApiCourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  percentage: number;
  completedLessonIds: string[];
}

/** Student-only endpoints: enrolling in a course and taking its quizzes. */
@Injectable({ providedIn: 'root' })
export class StudentLearningService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly enrollmentsState = signal<ApiEnrollment[]>([]);
  private readonly activityVersionState = signal(0);

  /** Reactive view of the last server-fetched enrollments (cleared on logout/role change). */
  readonly enrollments = this.enrollmentsState.asReadonly();
  /** Incremented whenever a student enrolls, completes a lesson, or submits a quiz. */
  readonly activityVersion = this.activityVersionState.asReadonly();

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user || user.role !== 'STUDENT') {
        this.clearState();
      }
    });
  }

  getMyEnrollments(): Observable<ApiEnrollment[]> {
    return this.http.get<ApiEnrollment[]>('/api/v1/enrollments/me').pipe(
      tap((list) => this.enrollmentsState.set(list)),
    );
  }

  isEnrolled(courseId: string): Observable<boolean> {
    return this.getMyEnrollments().pipe(
      map((list) => list.some((entry) => entry.courseId === courseId)),
    );
  }

  /** Redeeming a code enrolls the student in the whole course and refreshes enrollment state from the backend. */
  redeem(courseId: string, code: string): Observable<ApiEnrollment> {
    return this.http
      .post<ApiEnrollment>('/api/v1/access-codes/redeem', {
        courseId: courseId.trim(),
        code: code.trim(),
      })
      .pipe(
        switchMap((enrollment) =>
          this.getMyEnrollments().pipe(
            catchError(() => {
              this.enrollmentsState.update((current) => [
                enrollment,
                ...current.filter((item) => item.courseId !== enrollment.courseId),
              ]);
              return of([]);
            }),
            map(() => enrollment),
          ),
        ),
        tap(() => this.notifyActivity()),
      );
  }

  getQuiz(lessonId: string): Observable<ApiQuiz> {
    return this.http.get<ApiQuiz>(this.quizUrl(lessonId));
  }

  getQuizResult(lessonId: string): Observable<ApiQuizResult> {
    return this.http.get<ApiQuizResult>(`${this.quizUrl(lessonId)}/results`);
  }

  submitQuiz(lessonId: string, answers: string[]): Observable<ApiQuizResult> {
    return this.http
      .post<ApiQuizResult>(`${this.quizUrl(lessonId)}/submit`, { answers })
      .pipe(tap(() => this.notifyActivity()));
  }

  getCourseProgress(courseId: string): Observable<ApiCourseProgress> {
    return this.http.get<ApiCourseProgress>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/progress`,
    );
  }

  completeLesson(lessonId: string): Observable<void> {
    return this.http
      .put<void>(`/api/v1/lessons/${encodeURIComponent(lessonId)}/complete`, {})
      .pipe(tap(() => this.notifyActivity()));
  }

  notifyActivity(): void {
    this.activityVersionState.update((v) => v + 1);
  }

  clearState(): void {
    this.enrollmentsState.set([]);
  }

  private quizUrl(lessonId: string): string {
    return `/api/v1/lessons/${encodeURIComponent(lessonId)}/quiz`;
  }
}
