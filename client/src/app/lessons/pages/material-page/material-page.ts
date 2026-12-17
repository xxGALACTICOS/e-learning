import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { CourseApiService } from '../../../courses/api/course-api.service';
import {
  ApiCourseWithLessons,
  ApiLessonDetail,
  ApiLessonType,
  ApiQuizPreview,
  ApiWatchResponse,
} from '../../../courses/api/course-api.models';
import {
  ApiCourseProgress,
  ApiQuiz,
  ApiQuizResult,
  StudentLearningService,
} from '../../../courses/api/student-learning.service';
import { CurriculumSection, toCurriculum } from '../../../courses/curriculum';
import { ApiHomeworkSubmission, HomeworkService } from '../../services/homework.service';

const YOUTUBE_ID_PATTERN =
  /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i;
const MAX_HOMEWORK_BYTES = 10 * 1024 * 1024;
const ALLOWED_HOMEWORK_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);
const ALLOWED_HOMEWORK_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

const WATERMARK_POSITIONS = [
  'top-5 start-5',
  'top-5 end-5',
  'bottom-14 start-6',
  'bottom-14 end-6',
  'top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2',
] as const;

export type InlineRenderKind = 'pdf' | 'image' | 'audio' | 'video' | 'other';

@Component({
  selector: 'app-material-page',
  imports: [RouterLink],
  templateUrl: './material-page.html',
})
export class MaterialPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CourseApiService);
  private readonly learning = inject(StudentLearningService);
  private readonly homework = inject(HomeworkService);
  private readonly auth = inject(AuthService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly title = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly locked = signal(false);
  readonly previewMode = signal(false);
  readonly course = signal<ApiCourseWithLessons | null>(null);
  readonly lesson = signal<ApiLessonDetail | null>(null);
  readonly watch = signal<ApiWatchResponse | null>(null);
  readonly mediaError = signal(false);
  readonly refreshingMedia = signal(false);

  // Course theater layout & protection state
  readonly sidebarOpen = signal(true);
  readonly collapsedSectionIds = signal<Record<string, boolean>>({});
  readonly showWorksheetPreview = signal(true);
  readonly watermarkSlot = signal(0);
  private autoRetriedMedia = false;
  private pendingResumeTime: number | null = null;

  // Student progress state (loaded from backend)
  readonly courseProgress = signal<ApiCourseProgress | null>(null);
  readonly completing = signal(false);
  readonly completionError = signal<string | null>(null);

  // Quiz state (loaded from backend)
  readonly quiz = signal<ApiQuiz | null>(null);
  readonly quizPreview = signal<ApiQuizPreview | null>(null);
  readonly quizResult = signal<ApiQuizResult | null>(null);
  readonly selectedAnswers = signal<Record<number, string>>({});
  readonly submittingQuiz = signal(false);
  readonly quizError = signal<string | null>(null);

  // Student homework submission state (loaded from backend)
  readonly homeworkSubmission = signal<ApiHomeworkSubmission | null>(null);
  readonly uploadingHomework = signal(false);
  readonly removingHomework = signal(false);
  readonly homeworkError = signal<string | null>(null);
  readonly homeworkNotice = signal<string | null>(null);

  private currentCourseId = '';
  private currentLessonId = '';

  readonly completedLessonIds = computed<ReadonlySet<string>>(
    () => new Set(this.courseProgress()?.completedLessonIds ?? []),
  );

  readonly progressPercent = computed(() => {
    const progress = this.courseProgress();
    if (!progress || !progress.totalLessons) return 0;
    return Math.min(100, Math.max(0, Math.round(progress.percentage)));
  });

  readonly isCurrentLessonCompleted = computed(() => {
    const id = this.lesson()?.id;
    return !!id && (this.completedLessonIds().has(id) || this.quizResult() !== null);
  });

  readonly curriculumSections = computed<CurriculumSection[]>(() => {
    const current = this.course();
    if (!current) return [];
    return toCurriculum(current.lessons ?? [], current.sections);
  });

  readonly orderedLessons = computed(() =>
    this.curriculumSections().flatMap((section) => section.lessons),
  );

  readonly currentLessonIndex = computed(() => {
    const id = this.lesson()?.id;
    if (!id) return -1;
    return this.orderedLessons().findIndex((entry) => entry.id === id);
  });

  readonly previousLesson = computed<ApiLessonDetail | null>(() => {
    const index = this.currentLessonIndex();
    return index > 0 ? this.orderedLessons()[index - 1] : null;
  });

  readonly nextLesson = computed<ApiLessonDetail | null>(() => {
    const list = this.orderedLessons();
    const index = this.currentLessonIndex();
    return index >= 0 && index < list.length - 1 ? list[index + 1] : null;
  });

  readonly youtubeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.watch()?.url;
    if (!url) return null;
    const match = url.match(YOUTUBE_ID_PATTERN);
    if (!match) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(match[1])}?rel=0`,
    );
  });

  readonly materialRenderKind = computed<InlineRenderKind>(() => {
    const contentType = (this.watch()?.contentType ?? this.lesson()?.contentType ?? '').toLowerCase();
    const target = (
      this.watch()?.objectKey ??
      this.lesson()?.objectKey ??
      this.watch()?.url ??
      ''
    )
      .split('?')[0]
      .toLowerCase();

    if (contentType.includes('pdf') || target.endsWith('.pdf')) return 'pdf';
    if (
      contentType.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|svg)$/.test(target)
    ) {
      return 'image';
    }
    if (contentType.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/.test(target)) {
      return 'audio';
    }
    if (contentType.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(target)) {
      return 'video';
    }
    return 'other';
  });

  readonly showWatermark = computed(() => !this.previewMode() && !this.locked() && !!this.auth.user());

  readonly watermarkLabel = computed(() => {
    const user = this.auth.user();
    if (!user) return 'corex64';
    const name = `${user.firstName} ${user.lastName}`.trim();
    const parts = ['corex64', name, user.phone].filter(Boolean);
    return parts.join(' · ');
  });

  readonly watermarkPositionClass = computed(
    () => WATERMARK_POSITIONS[this.watermarkSlot() % WATERMARK_POSITIONS.length],
  );

  readonly safeDocumentUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.watch()?.url?.trim();
    if (!url) return null;
    const isSafe = url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
    if (!isSafe) return null;
    const targetUrl =
      this.materialRenderKind() === 'pdf' && !url.includes('#')
        ? `${url}#toolbar=0&navpanes=0`
        : url;
    return this.sanitizer.bypassSecurityTrustResourceUrl(targetUrl);
  });

  readonly materialFileName = computed(() => {
    const key = this.watch()?.objectKey ?? this.lesson()?.objectKey ?? '';
    const rawSegment = key.split('/').pop() ?? '';
    if (!rawSegment) return this.lesson()?.name ?? 'ملف مرفق';
    // Strip leading UUID prefix added by S3 upload keys (e.g. "<uuid>-filename.pdf")
    return rawSegment.replace(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
      '',
    );
  });

  readonly allQuestionsAnswered = computed(() => {
    const q = this.quiz();
    if (!q || !q.questions.length) return false;
    const answers = this.selectedAnswers();
    return q.questions.every((_, idx) => typeof answers[idx] === 'string' && answers[idx].length > 0);
  });

  readonly quizScorePercent = computed(() => {
    const result = this.quizResult();
    if (!result || !result.totalQuestions) return 0;
    return Math.round((result.score / result.totalQuestions) * 100);
  });

  constructor() {
    const watermarkTimer = setInterval(() => {
      this.watermarkSlot.update((slot) => (slot + 1) % WATERMARK_POSITIONS.length);
    }, 12_000);
    this.destroyRef.onDestroy(() => clearInterval(watermarkTimer));

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const courseId = params.get('courseID') ?? '';
      const lessonId = params.get('lessonId') ?? '';
      this.autoRetriedMedia = false;
      this.pendingResumeTime = null;
      this.load(courseId, lessonId);
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.previewMode() || this.locked()) return;
    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === 's' || key === 'p') {
        event.preventDefault();
      }
    }
  }

  blockContextMenu(event: Event): void {
    if (!this.previewMode()) {
      event.preventDefault();
    }
  }

  toggleProtectedFullscreen(stageElement: HTMLElement): void {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void stageElement.requestFullscreen?.();
    }
  }

  onVideoLoadedMetadata(video: HTMLVideoElement): void {
    this.autoRetriedMedia = false;
    if (this.pendingResumeTime !== null && this.pendingResumeTime > 0) {
      const target = this.pendingResumeTime;
      this.pendingResumeTime = null;
      try {
        video.currentTime = target;
      } catch {
        // Ignore seek errors on browsers that restrict immediate seeking before buffer ready.
      }
    }
  }

  onVideoError(video?: HTMLVideoElement): void {
    // If the short-lived stream token expired during a pause, silently mint a fresh one once.
    if (!this.autoRetriedMedia && !this.refreshingMedia() && this.lesson()) {
      this.autoRetriedMedia = true;
      if (video && Number.isFinite(video.currentTime) && video.currentTime > 0) {
        this.pendingResumeTime = video.currentTime;
      }
      this.refreshMaterialUrl();
      return;
    }
    this.mediaError.set(true);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  toggleSection(sectionId: string): void {
    this.collapsedSectionIds.update((map) => ({
      ...map,
      [sectionId]: !map[sectionId],
    }));
  }

  isSectionExpanded(sectionId: string): boolean {
    return !this.collapsedSectionIds()[sectionId];
  }

  sectionCompletedCount(section: CurriculumSection): number {
    const done = this.completedLessonIds();
    return section.lessons.filter((item) => done.has(item.id)).length;
  }

  lessonTypeLabel(type: ApiLessonType): string {
    switch (type) {
      case 'TUTORIAL':
        return 'فيديو';
      case 'ATTACHMENT':
        return 'ملف مرفق';
      case 'QUIZ':
        return 'اختبار';
      case 'HOMEWORK':
        return 'واجب';
    }
  }

  lessonTypeIcon(type: ApiLessonType): string {
    switch (type) {
      case 'TUTORIAL':
        return '▶';
      case 'ATTACHMENT':
        return '▤';
      case 'QUIZ':
        return '?';
      case 'HOMEWORK':
        return '✎';
    }
  }

  toggleWorksheetPreview(): void {
    this.showWorksheetPreview.update((v) => !v);
  }

  retry(): void {
    this.load(this.currentCourseId, this.currentLessonId);
  }

  onMediaError(): void {
    this.mediaError.set(true);
  }

  refreshMaterialUrl(): void {
    const lesson = this.lesson();
    if (!lesson || this.refreshingMedia()) return;
    this.refreshingMedia.set(true);
    this.mediaError.set(false);
    const req$ = this.previewMode()
      ? this.api.getLessonPreviewUrl(this.currentCourseId, lesson.id)
      : this.api.getLessonWatchUrl(this.currentCourseId, lesson.id);
    req$.subscribe({
      next: (watch) => {
        this.watch.set(watch);
        this.refreshingMedia.set(false);
      },
      error: (err: unknown) => {
        this.refreshingMedia.set(false);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.locked.set(true);
          return;
        }
        this.mediaError.set(true);
      },
    });
  }

  markLessonComplete(): void {
    const lesson = this.lesson();
    if (!lesson || lesson.type === 'QUIZ' || this.completing() || this.isCurrentLessonCompleted()) {
      return;
    }
    this.completing.set(true);
    this.completionError.set(null);
    this.learning.completeLesson(lesson.id).subscribe({
      next: () => {
        this.completing.set(false);
        this.loadCourseProgress(this.currentCourseId);
      },
      error: (err: unknown) => {
        this.completing.set(false);
        this.completionError.set(this.extractError(err, 'تعذّر تحديد هذا الدرس كمكتمل.'));
      },
    });
  }

  selectChoice(questionIndex: number, choice: string): void {
    if (this.quizResult() || this.submittingQuiz()) return;
    this.quizError.set(null);
    this.selectedAnswers.update((current) => ({ ...current, [questionIndex]: choice }));
  }

  submitQuiz(): void {
    const lesson = this.lesson();
    const quiz = this.quiz();
    if (!lesson || !quiz || this.submittingQuiz() || this.quizResult()) return;
    if (!this.allQuestionsAnswered()) {
      this.quizError.set('يرجى الإجابة عن جميع الأسئلة قبل التسليم.');
      return;
    }

    const answers = quiz.questions.map((_, idx) => this.selectedAnswers()[idx]);
    this.submittingQuiz.set(true);
    this.quizError.set(null);

    this.learning.submitQuiz(lesson.id, answers).subscribe({
      next: (result) => {
        this.quizResult.set(result);
        this.submittingQuiz.set(false);
        this.loadCourseProgress(this.currentCourseId);
      },
      error: (err: unknown) => {
        this.submittingQuiz.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.fetchExistingQuizResult(lesson.id);
          return;
        }
        this.quizError.set(this.extractError(err, 'تعذّر تسليم الاختبار. يرجى المحاولة مرة أخرى.'));
      },
    });
  }

  onHomeworkFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.uploadHomeworkFile(file);
    }
  }

  uploadHomeworkFile(file: File): void {
    const lesson = this.lesson();
    if (!lesson || lesson.type !== 'HOMEWORK' || this.uploadingHomework()) return;

    const lower = file.name.toLowerCase();
    const validType =
      ALLOWED_HOMEWORK_TYPES.has(file.type) ||
      ALLOWED_HOMEWORK_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validType) {
      this.homeworkError.set('يرجى رفع ملف بصيغة PDF أو PNG أو JPEG للواجب.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_HOMEWORK_BYTES) {
      this.homeworkError.set('يجب ألا يكون ملف الواجب فارغًا وألا يتجاوز حجمه 10 م.ب.');
      return;
    }

    this.uploadingHomework.set(true);
    this.homeworkError.set(null);
    this.homeworkNotice.set(null);

    this.homework.uploadSubmission(lesson.id, file).subscribe({
      next: (submission) => {
        this.homeworkSubmission.set(submission);
        this.uploadingHomework.set(false);
        this.homeworkNotice.set('تم رفع الواجب وحفظه بنجاح.');
        this.loadCourseProgress(this.currentCourseId);
      },
      error: (err: unknown) => {
        this.uploadingHomework.set(false);
        this.homeworkError.set(this.extractError(err, 'تعذّر رفع الواجب. يرجى المحاولة مرة أخرى.'));
      },
    });
  }

  withdrawHomework(): void {
    const lesson = this.lesson();
    const current = this.homeworkSubmission();
    if (!lesson || !current || current.status === 'GRADED' || this.removingHomework()) return;

    this.removingHomework.set(true);
    this.homeworkError.set(null);
    this.homeworkNotice.set(null);

    this.homework.deleteMySubmission(lesson.id).subscribe({
      next: () => {
        this.homeworkSubmission.set(null);
        this.removingHomework.set(false);
        this.homeworkNotice.set('تم حذف التسليم. يمكنك رفع ملف جديد في أي وقت.');
      },
      error: (err: unknown) => {
        this.removingHomework.set(false);
        this.homeworkError.set(this.extractError(err, 'تعذّر حذف هذا التسليم.'));
      },
    });
  }

  formatFileSize(bytes: number | null | undefined): string {
    if (!bytes) return '';
    return bytes < 1024 * 1024
      ? `${Math.ceil(bytes / 1024)} ك.ب`
      : `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
  }

  private load(courseId: string, lessonId: string): void {
    this.currentCourseId = courseId;
    this.currentLessonId = lessonId;
    this.loading.set(true);
    this.failed.set(false);
    this.errorMessage.set(null);
    this.locked.set(false);
    this.watch.set(null);
    this.mediaError.set(false);
    this.courseProgress.set(null);
    this.completionError.set(null);
    this.quiz.set(null);
    this.quizPreview.set(null);
    this.quizResult.set(null);
    this.selectedAnswers.set({});
    this.quizError.set(null);
    this.homeworkSubmission.set(null);
    this.homeworkError.set(null);
    this.homeworkNotice.set(null);
    this.showWorksheetPreview.set(true);

    if (!courseId || !lessonId) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }

    const role = this.auth.user()?.role;
    const isStaffPreview = role === 'TEACHER' || role === 'ADMIN';
    this.previewMode.set(isStaffPreview);

    const course$ = isStaffPreview
      ? this.api.getCourse(courseId)
      : this.api.getPublicCourse(courseId);

    course$.subscribe({
      next: (course) => {
        this.course.set(course);
        const lesson = course.lessons.find((entry) => entry.id === lessonId) ?? null;
        this.lesson.set(lesson);
        if (!lesson) {
          this.failed.set(true);
          this.errorMessage.set('تعذّر العثور على هذا الدرس داخل الكورس.');
          this.loading.set(false);
          return;
        }
        // Ensure the active lesson's section is expanded in the table of contents.
        if (lesson.sectionId) {
          this.collapsedSectionIds.update((map) => ({ ...map, [lesson.sectionId]: false }));
        }
        this.title.setTitle(`${lesson.name} · corex64`);

        if (isStaffPreview) {
          this.loadStaffPreview(courseId, lesson);
          return;
        }

        if (role !== 'STUDENT') {
          this.locked.set(true);
          this.loading.set(false);
          return;
        }

        this.loadStudentMaterial(courseId, lesson);
      },
      error: (err: unknown) => {
        this.failed.set(true);
        this.errorMessage.set(
          this.extractError(err, 'تعذّر تحميل هذا الدرس. قد يكون قد حُذف أو أن محتواه غير جاهز بعد.'),
        );
        this.loading.set(false);
      },
    });
  }

  private loadStaffPreview(courseId: string, lesson: ApiLessonDetail): void {
    if (lesson.type === 'QUIZ') {
      this.api.getQuizPreview(courseId, lesson.id).subscribe({
        next: (preview) => {
          this.quizPreview.set(preview);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.failed.set(true);
          this.errorMessage.set(this.extractError(err, 'تعذّر تحميل معاينة الاختبار.'));
          this.loading.set(false);
        },
      });
      return;
    }

    this.api.getLessonPreviewUrl(courseId, lesson.id).subscribe({
      next: (watch) => {
        this.watch.set(watch);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.failed.set(true);
        this.errorMessage.set(this.extractError(err, 'تعذّر تحميل معاينة الدرس.'));
        this.loading.set(false);
      },
    });
  }

  private loadStudentMaterial(courseId: string, lesson: ApiLessonDetail): void {
    this.learning.isEnrolled(courseId).subscribe({
      next: (enrolled) => {
        if (!enrolled) {
          this.locked.set(true);
          this.loading.set(false);
          return;
        }

        this.loadCourseProgress(courseId);

        if (lesson.type === 'QUIZ') {
          this.learning.getQuiz(lesson.id).subscribe({
            next: (quiz) => {
              this.quiz.set(quiz);
              this.fetchExistingQuizResult(lesson.id);
              this.loading.set(false);
            },
            error: (err: unknown) => {
              if (err instanceof HttpErrorResponse && err.status === 403) {
                this.locked.set(true);
              } else {
                this.failed.set(true);
                this.errorMessage.set(this.extractError(err, 'تعذّر تحميل هذا الاختبار.'));
              }
              this.loading.set(false);
            },
          });
          return;
        }

        if (lesson.type === 'HOMEWORK') {
          this.homework.getMySubmission(lesson.id).subscribe({
            next: (submission) => this.homeworkSubmission.set(submission),
            error: () => this.homeworkError.set('تعذّر تحميل حالة تسليم الواجب.'),
          });
        }

        this.api.getLessonWatchUrl(courseId, lesson.id).subscribe({
          next: (watch) => {
            this.watch.set(watch);
            this.loading.set(false);
          },
          error: (err: unknown) => {
            if (err instanceof HttpErrorResponse && err.status === 403) {
              this.locked.set(true);
            } else if (lesson.type === 'HOMEWORK') {
              this.watch.set(null);
            } else {
              this.failed.set(true);
              this.errorMessage.set(this.extractError(err, 'تعذّر تحميل محتوى الدرس.'));
            }
            this.loading.set(false);
          },
        });
      },
      error: (err: unknown) => {
        this.failed.set(true);
        this.errorMessage.set(this.extractError(err, 'تعذّر التحقق من اشتراكك في الكورس.'));
        this.loading.set(false);
      },
    });
  }

  private loadCourseProgress(courseId: string): void {
    this.learning.getCourseProgress(courseId).subscribe({
      next: (progress) => this.courseProgress.set(progress),
      error: () => undefined,
    });
  }

  private fetchExistingQuizResult(lessonId: string): void {
    this.learning.getQuizResult(lessonId).subscribe({
      next: (result) => this.quizResult.set(result),
      error: () => undefined,
    });
  }

  private extractError(err: unknown, fallback: string): string {
    const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
    return httpErr?.error?.detail ?? httpErr?.error?.message ?? fallback;
  }
}
