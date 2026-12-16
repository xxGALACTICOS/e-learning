import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroCheckMicro, heroClockMicro, heroPencilSquareMicro } from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { CourseApiService } from '../../../courses/services/course-api.service';
import { findCourseLesson } from '../../../courses/services/course-lessons';
import { CourseService } from '../../../courses/services/course.service';
import { adaptApiCourse } from '../../../courses/services/course-api.adapter';
import { Course } from '../../../courses/models/course.model';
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
  readonly saved = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly timerCircumference = TIMER_CIRCUMFERENCE;
  private remoteLoadedKey = '';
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
      if (!courseId || !lessonId) {
        this.loading.set(false);
        this.loadError.set(null);
        return;
      }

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

      const key = `${courseId}:${lessonId}`;
      if (this.remoteLoadedKey === key) return;
      this.remoteLoadedKey = key;
      void this.loadRemoteLesson(courseId, lessonId, course);
    });
  }

  private async loadRemoteLesson(
    courseId: string,
    lessonId: string,
    existingCourse: Course | undefined,
  ): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      let course = existingCourse;
      if (!course || !findCourseLesson(course, lessonId)) {
        const detail = await this.courseApi.getCourse(courseId);
        course = adaptApiCourse(detail, detail.lessons ?? []);
        this.courseService.upsertApiCourse(course);
      }

      const lesson = findCourseLesson(course, lessonId)?.lesson;
      if (!lesson) {
        this.loadError.set('This quiz lesson could not be found in the course.');
        return;
      }

      const meta = {
        title: lesson.title,
        courseTitle: course.title,
        durationSeconds: Math.max(1, lesson.duration) * 60,
      };

      if (this.mode() === 'instructor') {
        await this.quizService.loadRemoteQuizForEdit(courseId, lessonId, meta);
      } else {
        await this.quizService.loadRemoteQuiz(lessonId, meta);
        const result = await this.session.restoreResult(lessonId);
        if (result) this.courseService.setLessonCompleted(courseId, lessonId, true);
      }
    } catch (error) {
      const status =
        typeof error === 'object' && error !== null
          ? (error as { status?: number }).status
          : undefined;
      this.loadError.set(
        status === 403
          ? 'You need to be enrolled in this course to open this quiz.'
          : 'Could not load this quiz. Please check your connection and try again.',
      );
    } finally {
      this.loading.set(false);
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

  async saveQuiz(): Promise<void> {
    if (this.saving()) return;
    const params = this.queryParams();
    const courseId = params.get('courseId');
    const lessonId = params.get('lessonId');
    this.saveError.set(null);
    if (!courseId || !lessonId) {
      this.saveError.set('Open this quiz from a course lesson to save it.');
      return;
    }
    const quiz = this.quizService.quiz();
    const questions = quiz.questions.map((question) => ({
      question: question.prompt.trim(),
      choices: question.choices.map((choice) => choice.text.trim()).filter(Boolean),
      correctAnswer:
        question.choices.find((choice) => choice.id === question.correctChoiceId)?.text.trim() ?? '',
    }));
    if (
      !questions.length ||
      questions.some((question) => !question.question || question.choices.length < 2 || !question.correctAnswer)
    ) {
      this.saveError.set('Complete every question, its choices, and the correct answer before saving.');
      return;
    }
    this.saving.set(true);
    try {
      await this.courseApi.updateQuiz(courseId, lessonId, {
        name: quiz.title.trim() || undefined,
        questions,
      });
      this.saveError.set(null);
      this.saved.set(true);
      window.setTimeout(() => this.saved.set(false), 2400);
    } catch {
      this.saveError.set('Could not save the quiz. Please check your answers and try again.');
    } finally {
      this.saving.set(false);
    }
  }

  private formatTime(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
  }
}
