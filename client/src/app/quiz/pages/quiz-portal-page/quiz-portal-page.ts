import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroCheckMicro, heroClockMicro, heroPencilSquareMicro } from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { findCourseLesson } from '../../../courses/services/course-lessons';
import { CourseService } from '../../../courses/services/course.service';
import { QuizWorkspace } from '../../components/quiz-workspace/quiz-workspace';
import { QuizMode } from '../../models/quiz.model';
import { QuizService } from '../../services/quiz.service';
import { QuizSessionService } from '../../services/quiz-session.service';

const TIMER_CIRCUMFERENCE = 276.5;

@Component({
  selector: 'app-quiz-portal-page',
  imports: [RouterLink, NgIcon, QuizWorkspace],
  viewProviders: [
    provideIcons({
      heroCheckMicro,
      heroClockMicro,
      heroPencilSquareMicro,
    }),
  ],
  templateUrl: './quiz-portal-page.html',
})
export class QuizPortalPage {
  private readonly route = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);
  private readonly session = inject(QuizSessionService);
  private readonly courseService = inject(CourseService);

  readonly mode = toSignal(
    this.route.data.pipe(map((data) => (data['mode'] as QuizMode | undefined) ?? 'instructor')),
    {
      initialValue: (this.route.snapshot.data['mode'] as QuizMode | undefined) ?? 'instructor',
    },
  );

  readonly quiz = this.quizService.quiz;
  readonly questions = this.quizService.questions;
  readonly totalPoints = this.quizService.totalPoints;
  readonly started = this.session.started;
  readonly submitted = this.session.submitted;
  readonly saved = signal(false);

  readonly timerCircumference = TIMER_CIRCUMFERENCE;
  private remoteLoadedLessonId = '';
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly backLink = computed(() => {
    const courseId = this.queryParams().get('courseId');
    if (!courseId) return null;
    const lessonId = this.queryParams().get('lessonId');
    return lessonId ? `/course/${courseId}/lesson/${lessonId}` : `/course/${courseId}`;
  });
  readonly durationSeconds = computed(() => this.quiz().durationSeconds);
  readonly durationMinutes = computed(() => Math.max(1, Math.round(this.durationSeconds() / 60)));
  readonly timeLabel = computed(() =>
    this.formatTime(
      this.mode() === 'instructor' ? this.durationSeconds() : this.session.remainingSeconds(),
    ),
  );
  readonly timerFraction = computed(() => {
    const total = this.durationSeconds();
    if (total <= 0) return 0;
    const current = this.mode() === 'instructor' ? total : this.session.remainingSeconds();
    return Math.min(1, Math.max(0, current / total));
  });
  readonly timerDashOffset = computed(() => TIMER_CIRCUMFERENCE * (1 - this.timerFraction()));
  readonly timerToneClass = computed(() => {
    if (this.mode() === 'instructor') return 'text-[#4378ea]';
    if (this.submitted()) return 'text-emerald-500';
    if (this.session.remainingSeconds() <= 60) return 'text-rose-500';
    if (this.session.remainingSeconds() <= 5 * 60) return 'text-amber-500';
    return 'text-[#4378ea]';
  });
  readonly timerStatusLabel = computed(() => {
    if (this.mode() === 'instructor') return 'Duration';
    if (this.submitted()) return 'Submitted';
    if (this.started()) return 'Time left';
    return 'Not started';
  });

  constructor() {
    effect(() => {
      const params = this.queryParams();
      const courseId = params.get('courseId');
      const lessonId = params.get('lessonId');
      if (!courseId || !lessonId) return;

      const course = this.courseService.getCourseById(courseId);
      const lesson = findCourseLesson(course, lessonId)?.lesson;
      const storedQuiz = lesson?.quiz;

      this.session.configure(courseId, lessonId);

      if (storedQuiz) {
        if (this.quizService.quiz().id === storedQuiz.id) return;
        this.quizService.loadQuiz({
          ...structuredClone(storedQuiz),
          courseTitle: course?.title ?? storedQuiz.courseTitle,
        });
        return;
      }

      // Backend-backed lessons don't embed quiz questions in the course store;
      // load them from GET /api/v1/lessons/{lessonId}/quiz on demand.
      const isApiCourse = !course || course.source === 'api' || !!lesson;
      if (isApiCourse && this.remoteLoadedLessonId !== lessonId) {
        this.remoteLoadedLessonId = lessonId;
        void this.loadRemoteQuiz(courseId, lessonId, lesson?.title, course?.title, lesson?.duration);
      }
    });
  }

  private async loadRemoteQuiz(
    courseId: string,
    lessonId: string,
    title?: string,
    courseTitle?: string,
    durationMinutes?: number,
  ): Promise<void> {
    try {
      await this.quizService.loadRemoteQuiz(lessonId, {
        title: title ? `${title}` : undefined,
        courseTitle,
        durationSeconds: durationMinutes ? Math.max(1, durationMinutes) * 60 : undefined,
      });
      if (this.mode() === 'student') {
        const result = await this.session.restoreResult(lessonId);
        if (result) this.courseService.setLessonCompleted(courseId, lessonId, true);
      }
    } catch {
      // Keep the seeded quiz when the backend quiz cannot be loaded.
    }
  }

  modeTabClass(target: QuizMode): string {
    const base = 'rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors';
    return this.mode() === target
      ? `${base} bg-white text-[#263650] shadow-[0_2px_8px_-2px_rgba(38,54,80,0.18)]`
      : `${base} text-[#8a98ad] hover:text-[#263650]`;
  }

  setDurationMinutes(minutes: string | number): void {
    const parsed = Number(minutes);
    if (!Number.isFinite(parsed)) return;
    this.quizService.setDurationMinutes(parsed);
  }

  saveQuiz(): void {
    this.saved.set(true);
    window.setTimeout(() => this.saved.set(false), 2400);
  }

  private formatTime(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
  }
}
