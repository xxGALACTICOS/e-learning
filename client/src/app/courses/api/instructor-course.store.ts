import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { Course, CourseStatus } from '../models/course.model';
import { CourseService, CreateCourseInput } from '../services/course.service';
import { CourseApiService } from './course-api.service';
import {
  toApiCourseStatus,
  toApiGrade,
  toCourseViewModel,
  toCourseWithLessonsViewModel,
} from './course-api.mapper';
import { CreateApiLesson, CreateApiQuiz, CreateApiUpload, UpdateApiLesson, UpdateApiQuiz, ApiSection } from './course-api.models';

export type CourseLoadState = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

@Injectable({ providedIn: 'root' })
export class InstructorCourseStore {
  private readonly api = inject(CourseApiService);
  /** The shared view-model cache is the single source of truth for course state. */
  private readonly viewModelCache = inject(CourseService);
  /** Prevent an in-flight course GET from overwriting lessons created after that GET began. */
  private readonly courseMutationVersions = new Map<string, number>();
  private readonly courseLoadStates = signal<Record<string, CourseLoadState>>({});

  readonly courses = this.viewModelCache.courses;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasCourses = computed(() => this.courses().length > 0);

  courseState(id: string): CourseLoadState {
    return this.courseLoadStates()[id] ?? 'idle';
  }

  getCourseById(id: string): Course | undefined {
    return this.viewModelCache.getCourseById(id);
  }

  loadCourses(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listCourses({ page: 0, size: 100 }).pipe(
      switchMap((first) => {
        const rest = Array.from({ length: Math.max((first.totalPages ?? 1) - 1, 0) }, (_, index) =>
          this.api.listCourses({ page: index + 1, size: 100 }),
        );
        return rest.length
          ? forkJoin(rest).pipe(map((pages) => [first, ...pages].flatMap((page) => page.content)))
          : of(first.content);
      }),
    ).subscribe({
      next: (apiCourses) => {
        const courses = apiCourses.map(toCourseViewModel);
        this.viewModelCache.replaceCourses(courses);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        // Keep any course view models already loaded; a failed list request is not proof that
        // they were removed, and clearing them would break editors navigating with cached data.
        this.error.set(this.errorMessage(error, 'Could not load courses.'));
        this.loading.set(false);
      },
    });
  }

  updateCourseStatus(id: string, status: CourseStatus): Observable<Course> {
    this.error.set(null);
    return this.api.updateCourseStatus(id, toApiCourseStatus(status)).pipe(
      map(toCourseViewModel),
      tap((course) => {
        const existing = this.viewModelCache.getCourseById(id);
        this.viewModelCache.upsertCourse({
          ...existing,
          ...course,
          sections: existing?.sections ?? course.sections,
        });
      }),
    );
  }

  loadCourse(id: string): void {
    const requestedMutationVersion = this.courseMutationVersions.get(id) ?? 0;
    this.setCourseState(id, 'loading');
    this.api.getCourse(id).subscribe({
      next: (response) => {
        // A POST/PATCH that completed while this GET was in flight is newer than this response.
        if ((this.courseMutationVersions.get(id) ?? 0) !== requestedMutationVersion) {
          if (this.viewModelCache.getCourseById(id)) this.setCourseState(id, 'ready');
          return;
        }
        const serverCourse = toCourseWithLessonsViewModel(response);
        this.viewModelCache.upsertCourse(serverCourse);
        this.setCourseState(id, 'ready');
      },
      error: (error: unknown) => {
        const notFound = error instanceof HttpErrorResponse && error.status === 404;
        this.setCourseState(id, notFound ? 'not-found' : 'error');
        this.error.set(
          this.errorMessage(error, notFound ? 'This course could not be found.' : 'Could not load this course.'),
        );
      },
    });
  }

  createCourse(input: CreateCourseInput): Observable<Course> {
    this.error.set(null);
    return this.api.createCourse({
      name: input.title.trim(),
      description: input.description.trim(),
      grade: toApiGrade(input.year),
      price: input.price ?? 0,
      coverImage: input.image.trim() || null,
      subject: input.subject.trim() || null,
    }).pipe(
      map(toCourseViewModel),
      tap((apiCourse) => {
        const course: Course = {
          ...apiCourse,
          subject: apiCourse.subject || input.subject.trim(),
          instructor: apiCourse.instructor || input.instructor.trim(),
        };
        this.viewModelCache.upsertCourse(course);
      }),
    );
  }

  updateCourse(id: string, input: Partial<CreateCourseInput>): Observable<Course> {
    this.error.set(null);
    const patch = {
      ...(input.title !== undefined ? { name: input.title.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.year !== undefined ? { grade: toApiGrade(input.year) } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.image !== undefined ? { coverImage: input.image.trim() || null } : {}),
      ...(input.subject !== undefined ? { subject: input.subject.trim() || null } : {}),
      ...(input.status !== undefined ? { status: toApiCourseStatus(input.status) } : {}),
    };
    return this.api.updateCourse(id, patch).pipe(
      map(toCourseViewModel),
      tap((course) => {
        const existing = this.viewModelCache.getCourseById(id);
        const updated: Course = {
          ...existing,
          ...course,
          subject: course.subject || existing?.subject || '',
          instructor: course.instructor || existing?.instructor || '',
          sections: existing?.sections ?? course.sections,
        };
        this.viewModelCache.upsertCourse(updated);
      }),
    );
  }

  deleteCourse(id: string): Observable<void> {
    this.error.set(null);
    return this.api.deleteCourse(id).pipe(
      tap(() => this.viewModelCache.deleteCourse(id)),
    );
  }

  createSection(courseId: string, name: string, position: number): Observable<ApiSection> {
    this.error.set(null);
    return this.api.createSection(courseId, { name, position }).pipe(tap(() => this.loadCourse(courseId)));
  }

  updateSection(courseId: string, sectionId: string, name: string): Observable<ApiSection> {
    this.error.set(null);
    return this.api.updateSection(courseId, sectionId, { name }).pipe(tap(() => this.loadCourse(courseId)));
  }

  deleteSection(courseId: string, sectionId: string): Observable<void> {
    this.error.set(null);
    return this.api.deleteSection(courseId, sectionId).pipe(tap(() => this.loadCourse(courseId)));
  }

  createQuiz(courseId: string, input: CreateApiQuiz): Observable<unknown> {
    this.error.set(null);
    return this.api.createQuiz(courseId, input).pipe(tap(() => this.markCourseMutated(courseId)));
  }

  updateQuiz(courseId: string, lessonId: string, input: UpdateApiQuiz): Observable<unknown> {
    this.error.set(null);
    return this.api.updateQuiz(courseId, lessonId, input).pipe(tap(() => this.markCourseMutated(courseId)));
  }

  createUploadIntent(input: CreateApiUpload, idempotencyKey: string) {
    return this.api.createUploadIntent(input, idempotencyKey);
  }

  createLesson(courseId: string, input: CreateApiLesson): Observable<unknown> {
    this.error.set(null);
    // Do not fire a GET from inside the POST completion. The editor navigates after the POST
    // succeeds, and the destination page performs its own fresh GET.
    return this.api.createLesson(courseId, input).pipe(tap(() => this.markCourseMutated(courseId)));
  }

  replaceTutorialMaterial(courseId: string, lessonId: string, url: string): Observable<unknown> {
    this.error.set(null);
    return this.api.replaceTutorialMaterial(courseId, lessonId, url).pipe(tap(() => this.markCourseMutated(courseId)));
  }

  updateLesson(courseId: string, lessonId: string, patch: UpdateApiLesson): Observable<unknown> {
    this.error.set(null);
    return this.api.updateLesson(courseId, lessonId, patch).pipe(tap(() => this.markCourseMutated(courseId)));
  }

  deleteLesson(courseId: string, lessonId: string): Observable<void> {
    this.error.set(null);
    return this.api.deleteLesson(courseId, lessonId).pipe(
      tap(() => this.loadCourse(courseId)),
    );
  }

  updateLessons(courseId: string, lessonIds: string[], patch: UpdateApiLesson): Observable<unknown> {
    if (!lessonIds.length) return of([]);
    this.error.set(null);
    return forkJoin(lessonIds.map((lessonId) => this.api.updateLesson(courseId, lessonId, patch))).pipe(
      tap(() => this.loadCourse(courseId)),
    );
  }

  reorderLessons(courseId: string, orderedLessonIds: string[]): Observable<unknown> {
    if (!orderedLessonIds.length) return of([]);
    this.error.set(null);
    return forkJoin(orderedLessonIds.map((lessonId, index) =>
      this.api.updateLesson(courseId, lessonId, { position: index + 1 }),
    )).pipe(tap(() => this.loadCourse(courseId)));
  }

  deleteLessons(courseId: string, lessonIds: string[]): Observable<unknown> {
    if (!lessonIds.length) return of([]);
    this.error.set(null);
    return forkJoin(lessonIds.map((lessonId) => this.api.deleteLesson(courseId, lessonId))).pipe(
      tap(() => this.loadCourse(courseId)),
    );
  }

  private markCourseMutated(courseId: string): void {
    this.courseMutationVersions.set(courseId, (this.courseMutationVersions.get(courseId) ?? 0) + 1);
  }

  private setCourseState(id: string, state: CourseLoadState): void {
    this.courseLoadStates.update((states) => ({ ...states, [id]: state }));
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const body = (error as { error?: unknown }).error;
      if (typeof body === 'string' && body.trim()) return body;
      if (typeof body === 'object' && body !== null) {
        if ('detail' in body) {
          const detail = (body as { detail?: unknown }).detail;
          if (typeof detail === 'string' && detail.trim()) return detail;
        }
        if ('message' in body) {
          const message = (body as { message?: unknown }).message;
          if (typeof message === 'string' && message.trim()) return message;
        }
      }
    }
    return fallback;
  }
}
