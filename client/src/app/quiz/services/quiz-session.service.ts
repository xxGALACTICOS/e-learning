import { Injectable, computed, inject, signal } from '@angular/core';
import { QuizService } from './quiz.service';

@Injectable({
  providedIn: 'root',
})
export class QuizSessionService {
  private readonly quizService = inject(QuizService);

  private readonly startedState = signal(false);
  private readonly submittedState = signal(false);
  private readonly deadlineState = signal<number | null>(null);
  private readonly nowState = signal(Date.now());
  private timerId: ReturnType<typeof setInterval> | null = null;

  readonly started = this.startedState.asReadonly();
  readonly submitted = this.submittedState.asReadonly();

  readonly remainingSeconds = computed(() => {
    const deadline = this.deadlineState();
    if (deadline === null) return this.quizService.quiz().durationSeconds;
    return Math.max(0, Math.ceil((deadline - this.nowState()) / 1000));
  });

  start(): void {
    if (this.startedState() || this.submittedState()) return;

    const now = Date.now();
    this.nowState.set(now);
    this.deadlineState.set(now + this.quizService.quiz().durationSeconds * 1000);
    this.startedState.set(true);
    this.startTicking();
  }

  submit(): void {
    if (this.submittedState()) return;
    this.stopTicking();
    this.startedState.set(true);
    this.submittedState.set(true);
  }

  private startTicking(): void {
    this.stopTicking();
    this.timerId = setInterval(() => {
      this.nowState.set(Date.now());
      if (this.remainingSeconds() <= 0) this.submit();
    }, 500);
  }

  private stopTicking(): void {
    if (this.timerId === null) return;
    clearInterval(this.timerId);
    this.timerId = null;
  }
}
