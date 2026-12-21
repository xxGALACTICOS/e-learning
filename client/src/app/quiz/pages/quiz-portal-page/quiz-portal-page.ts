import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroCheckMicro, heroClockMicro, heroPencilSquareMicro } from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { CourseApiService } from '../../../courses/api/course-api.service';
import { QuizWorkspace } from '../../components/quiz-workspace/quiz-workspace';
import { QuizMode } from '../../models/quiz.model';
import { QuizService } from '../../services/quiz.service';
import { QuizSessionService } from '../../services/quiz-session.service';

const TIMER_CIRCUMFERENCE = 276.5;
const CHOICE_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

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
  private readonly courseApi = inject(CourseApiService);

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
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly timerCircumference = TIMER_CIRCUMFERENCE;
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly courseId = computed(() => this.queryParams().get('courseId'));
  readonly lessonId = computed(() => this.queryParams().get('lessonId'));
  readonly hasQuizContext = computed(() => Boolean(this.courseId() && this.lessonId()));
  readonly backLink = computed(() => {
    const courseId = this.courseId();
    if (!courseId) return null;
    return this.mode() === 'instructor'
      ? `/instructor-portal/courses/${courseId}`
      : `/course/${courseId}`;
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
    if (this.mode() === 'instructor') return 'المدة';
    if (this.submitted()) return 'تم التسليم';
    if (this.started()) return 'الوقت المتبقي';
    return 'لم يبدأ بعد';
  });

  constructor() {
    effect(() => {
      const courseId = this.courseId();
      const lessonId = this.lessonId();
      const mode = this.mode();
      if (!courseId || !lessonId || mode !== 'instructor') return;

      this.loading.set(true);
      this.errorMessage.set(null);
      this.courseApi.getQuizPreview(courseId, lessonId).subscribe({
        next: (preview) => {
          this.quizService.loadQuiz({
            id: preview.id,
            title: preview.name,
            courseTitle: '',
            durationSeconds: 30 * 60,
            questions: preview.questions.map((q, qIdx) => {
              const qId = `q-${qIdx + 1}`;
              const choices = q.choices.map((text, cIdx) => ({
                id: `${qId}-c-${cIdx + 1}`,
                label: CHOICE_LABELS[cIdx] ?? String(cIdx + 1),
                text,
              }));
              const correctChoice = choices.find((c) => c.text === q.correctAnswer);
              return {
                id: qId,
                prompt: q.question,
                imageUrl: null,
                points: 1,
                choices,
                correctChoiceId: correctChoice?.id ?? null,
              };
            }),
          });
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('تعذّر تحميل هذا الاختبار من الخادم.');
          this.loading.set(false);
        },
      });
    });
  }

  setDurationMinutes(minutes: string | number): void {
    const parsed = Number(minutes);
    if (!Number.isFinite(parsed)) return;
    this.quizService.setDurationMinutes(parsed);
  }

  saveQuiz(): void {
    const courseId = this.courseId();
    const lessonId = this.lessonId();
    if (!courseId || !lessonId) {
      this.errorMessage.set('افتح اختبارًا من داخل أحد الكورسات في لوحة المعلّم لحفظ التغييرات.');
      return;
    }

    const questions = this.questions();
    const payload = questions.map((q) => {
      const choices = q.choices.map((c) => c.text.trim()).filter(Boolean);
      const correctChoice = q.choices.find((c) => c.id === q.correctChoiceId)?.text.trim() ?? '';
      return {
        question: q.prompt.trim(),
        choices,
        correctAnswer: correctChoice,
      };
    });

    if (
      payload.length === 0 ||
      payload.some((q) => !q.question || q.choices.length < 2 || !q.choices.includes(q.correctAnswer))
    ) {
      this.errorMessage.set('يجب أن يحتوي كل سؤال على نص، وخيارين على الأقل، وإجابة صحيحة محددة.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.courseApi.updateQuiz(courseId, lessonId, { questions: payload }).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
        window.setTimeout(() => this.saved.set(false), 2400);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
        this.errorMessage.set(
          httpErr?.error?.detail ?? httpErr?.error?.message ?? 'تعذّر حفظ تعديلات الاختبار.',
        );
      },
    });
  }

  private formatTime(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
  }
}
