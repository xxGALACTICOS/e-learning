import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiQuizResult } from '../../courses/models/course-api.model';
import { CourseApiService } from '../../courses/services/course-api.service';
import { CourseService } from '../../courses/services/course.service';
import { QuizService } from './quiz.service';

@Injectable({
  providedIn: 'root',
})
export class QuizSessionService {
  private readonly quizService = inject(QuizService);
  private readonly courseApi = inject(CourseApiService);
  private readonly courseService = inject(CourseService);

  private readonly startedState = signal(false);
  private readonly submittedState = signal(false);
  private readonly submittingState = signal(false);
  private readonly deadlineState = signal<number | null>(null);
  private readonly nowState = signal(Date.now());
  private readonly resultState = signal<ApiQuizResult | null>(null);
  private readonly errorState = signal<string | null>(null);
  private lessonIdState = '';
  private courseIdState = '';
  private timerId: ReturnType<typeof setInterval> | null = null;

  readonly started = this.startedState.asReadonly();
  readonly submitted = this.submittedState.asReadonly();
  readonly submitting = this.submittingState.asReadonly();
  readonly result = this.resultState.asReadonly();
  readonly error = this.errorState.asReadonly();

  readonly remainingSeconds = computed(() => {
    const deadline = this.deadlineState();
    if (deadline === null) return this.quizService.quiz().durationSeconds;
    return Math.max(0, Math.ceil((deadline - this.nowState()) / 1000));
  });

  /** Binds the current session to a backend lesson (enables submit API calls). */
  configure(courseId: string | null, lessonId: string | null): void {
    const nextCourse = courseId ?? '';
    const nextLesson = lessonId ?? '';
    if (nextCourse === this.courseIdState && nextLesson === this.lessonIdState) return;
    this.reset();
    this.courseIdState = nextCourse;
    this.lessonIdState = nextLesson;
  }

  reset(): void {
    this.stopTicking();
    this.startedState.set(false);
    this.submittedState.set(false);
    this.submittingState.set(false);
    this.deadlineState.set(null);
    this.resultState.set(null);
    this.errorState.set(null);
  }

  /** Restores a previously submitted backend result for a lesson, if any. */
  async restoreResult(lessonId: string): Promise<ApiQuizResult | null> {
    try {
      const result = await this.courseApi.getQuizResults(lessonId);
      this.applyResult(result);
      return result;
    } catch {
      return null;
    }
  }

  applyResult(result: ApiQuizResult): void {
    this.stopTicking();
    this.resultState.set(result);
    this.startedState.set(true);
    this.submittedState.set(true);
  }

  start(): void {
    if (this.startedState() || this.submittedState()) return;

    const now = Date.now();
    this.nowState.set(now);
    this.deadlineState.set(now + this.quizService.quiz().durationSeconds * 1000);
    this.startedState.set(true);
    this.startTicking();
  }

  async submit(): Promise<void> {
    if (this.submittedState() || this.submittingState()) return;

    // Remote student quiz: submit answers to the backend and let it grade.
    if (this.lessonIdState && this.courseIdState) {
      this.submittingState.set(true);
      this.errorState.set(null);
      try {
        const result = await this.courseApi.submitQuiz(
          this.lessonIdState,
          this.quizService.answerTexts(),
        );
        this.applyResult(result);
        this.courseService.setLessonCompleted(this.courseIdState, this.lessonIdState, true);
      } catch (error) {
        const status =
          typeof error === 'object' && error !== null
            ? (error as { status?: number }).status
            : undefined;
        if (status === 409) {
          // Already submitted on the server: restore the stored result instead.
          await this.restoreResult(this.lessonIdState);
        } else {
          const body =
            typeof error === 'object' && error !== null
              ? (error as { error?: unknown }).error
              : null;
          const message =
            typeof body === 'string'
              ? body
              : body && typeof body === 'object' && typeof (body as Record<string, unknown>)['message'] === 'string'
                ? ((body as Record<string, unknown>)['message'] as string)
                : null;
          this.errorState.set(message || 'Could not submit your quiz. Please try again.');
        }
      } finally {
        this.submittingState.set(false);
      }
      return;
    }

    // Local/mock quiz: grade immediately from the seeded answer key.
    this.stopTicking();
    this.startedState.set(true);
    this.submittedState.set(true);
  }

  private startTicking(): void {
    this.stopTicking();
    this.timerId = setInterval(() => {
      this.nowState.set(Date.now());
      if (this.remainingSeconds() <= 0) void this.submit();
    }, 500);
  }

  private stopTicking(): void {
    if (this.timerId === null) return;
    clearInterval(this.timerId);
    this.timerId = null;
  }
}
