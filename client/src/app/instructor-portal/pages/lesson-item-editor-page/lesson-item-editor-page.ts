import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowUpTrayMicro,
  heroCheckMicro,
  heroClipboardDocumentCheckMicro,
  heroDocumentTextMicro,
  heroInboxArrowDownMicro,
  heroPencilSquareMicro,
  heroVideoCameraMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { CreateLessonItemInput } from '../../../courses/services/course.service';
import { Section } from '../../../courses/models/course-section.model';
import { CourseApiService } from '../../../courses/api/course-api.service';
import { InstructorCourseStore } from '../../../courses/api/instructor-course.store';
import {
  LessonEditorType,
  LessonItem,
} from '../../../lessons/models/lesson.model';
import { QuizWorkspace } from '../../../quiz/components/quiz-workspace/quiz-workspace';
import { QuizService } from '../../../quiz/services/quiz.service';
import { PortalBreadcrumbs } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import type { PortalBreadcrumb } from '../../components/portal-breadcrumbs/portal-breadcrumbs';

type VideoSourceMode = 'link' | 'upload';

type LessonLoadState = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

type EditorViewState =
  | 'loading-course'
  | 'course-not-found'
  | 'request-failed'
  | 'section-not-found'
  | 'loading-lesson'
  | 'lesson-not-found'
  | 'ready-create'
  | 'ready-edit';

interface ParsedVideoLink {
  kind: 'youtube' | 'file' | 'invalid';
  id?: string;
  url?: string;
}

const YOUTUBE_PATTERN =
  /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i;
const DIRECT_VIDEO_PATTERN = /^https?:\/\/\S+\.(mp4|webm|ogg|ogv|mov|m4v)([?#]\S*)?$/i;

function parseVideoLink(value: string): ParsedVideoLink {
  const raw = value.trim();
  if (!raw) return { kind: 'invalid' };

  const youtube = raw.match(YOUTUBE_PATTERN);
  if (youtube) return { kind: 'youtube', id: youtube[1] };
  if (/^[\w-]{11}$/.test(raw)) return { kind: 'youtube', id: raw };
  if (DIRECT_VIDEO_PATTERN.test(raw)) return { kind: 'file', url: raw };
  return { kind: 'invalid' };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;

  const units = ['ك.ب', 'م.ب', 'ج.ب'];
  let value = bytes;
  let unit = -1;
  do {
    value /= 1024;
    unit += 1;
  } while (value >= 1024 && unit < units.length - 1);

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

const TYPE_META: Record<
  LessonEditorType,
  { label: string; icon: string; defaultDuration: number }
> = {
  quiz: { label: 'اختبار', icon: 'heroClipboardDocumentCheckMicro', defaultDuration: 30 },
  video: { label: 'فيديو', icon: 'heroVideoCameraMicro', defaultDuration: 10 },
  article: { label: 'ملف مرفق', icon: 'heroDocumentTextMicro', defaultDuration: 8 },
  homework: { label: 'واجب', icon: 'heroInboxArrowDownMicro', defaultDuration: 1 },
};

function toEditorType(value: string | null | undefined): LessonEditorType {
  if (value === 'quiz') return 'quiz';
  if (value === 'tutorial') return 'video';
  if (value === 'attachment') return 'article';
  if (value === 'homework') return 'homework';
  if (value === 'article' || value === 'pdf') return 'article';
  return 'video';
}

@Component({
  selector: 'app-lesson-item-editor-page',
  imports: [ReactiveFormsModule, NgIcon, QuizWorkspace, PortalBreadcrumbs],
  viewProviders: [
    provideIcons({
      heroArrowUpTrayMicro,
      heroCheckMicro,
      heroClipboardDocumentCheckMicro,
      heroDocumentTextMicro,
      heroInboxArrowDownMicro,
      heroPencilSquareMicro,
      heroVideoCameraMicro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './lesson-item-editor-page.html',
})
export class LessonItemEditorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseStore = inject(InstructorCourseStore);
  private readonly courseApi = inject(CourseApiService);
  private readonly quizService = inject(QuizService);

  readonly courseId = toSignal(this.route.paramMap.pipe(map((params) => params.get('courseId'))), {
    initialValue: this.route.snapshot.paramMap.get('courseId'),
  });
  // The route carries the persisted section ID.
  readonly sectionId = toSignal(this.route.paramMap.pipe(map((params) => params.get('sectionId'))), {
    initialValue: this.route.snapshot.paramMap.get('sectionId'),
  });
  readonly lessonId = toSignal(this.route.paramMap.pipe(map((params) => params.get('lessonId'))), {
    initialValue: this.route.snapshot.paramMap.get('lessonId'),
  });
  private readonly typeParam = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('type'))),
    { initialValue: this.route.snapshot.paramMap.get('type') },
  );

  readonly course = computed(() => {
    const id = this.courseId();
    return id ? (this.courseStore.getCourseById(id) ?? null) : null;
  });
  readonly section = computed<Section | null>(() => {
    const sectionId = this.sectionId();
    if (!sectionId) return null;
    return this.course()?.sections.find((entry) => entry.id === sectionId) ?? null;
  });
  readonly sectionItems = computed(() => this.section()?.lectures[0]?.items ?? []);
  readonly lecture = computed(() => this.section()?.lectures[0] ?? null);
  readonly existingItem = computed<LessonItem | null>(() => {
    const lessonId = this.lessonId();
    if (!lessonId) return null;
    return this.sectionItems().find((item) => item.id === lessonId) ?? null;
  });

  readonly editorType = computed<LessonEditorType>(() => {
    const item = this.existingItem();
    if (item) return toEditorType(item.type);
    return toEditorType(this.typeParam());
  });
  readonly typeMeta = computed(() => TYPE_META[this.editorType()]);
  readonly isEditing = computed(() => !!this.lessonId());

  private readonly lessonState = signal<LessonLoadState>('idle');
  readonly viewState = computed<EditorViewState>(() => {
    const courseId = this.courseId();
    if (!courseId) return 'course-not-found';

    // Even when a course is present in the shared cache, wait for this editor's own load to
    // finish before deciding that a section or lesson is missing.
    const courseState = this.courseStore.courseState(courseId);
    if (courseState === 'not-found') return 'course-not-found';
    if (courseState === 'error') return 'request-failed';
    if (courseState !== 'ready') return 'loading-course';

    const course = this.course();
    if (!course) return 'loading-course';
    if (!this.sectionId() || !this.section()) return 'section-not-found';

    const lessonId = this.lessonId();
    if (!lessonId) return 'ready-create';

    const state = this.lessonState();
    if (state === 'not-found') return 'lesson-not-found';
    if (state === 'error') return 'request-failed';
    if (state !== 'ready' || !this.existingItem()) return 'loading-lesson';
    return 'ready-edit';
  });

  readonly breadcrumbs = computed<PortalBreadcrumb[]>(() => {
    const courseId = this.courseId();
    const items: PortalBreadcrumb[] = [{ label: 'الكورسات', link: '/instructor-portal/courses' }];
    if (courseId) {
      items.push({
        label: this.course()?.title ?? 'كورس',
        link: `/instructor-portal/courses/${courseId}`,
      });
    }
    const section = this.section();
    if (section) items.push({ label: section.title });
    items.push({
      label: this.isEditing() ? `تعديل ${this.typeMeta().label}` : `${this.typeMeta().label} جديد`,
    });
    return items;
  });

  private readonly loadedQuiz = signal<import('../../../quiz/models/quiz.model').Quiz | null>(null);
  readonly questions = this.quizService.questions;
  readonly totalPoints = this.quizService.totalPoints;

  readonly videoMode = signal<VideoSourceMode>('link');
  readonly videoFile = signal<File | null>(null);
  readonly homeworkFile = signal<File | null>(null);
  readonly videoFileName = signal('');
  readonly videoFileSize = signal('');
  readonly articleFile = signal<File | null>(null);
  readonly articleFileName = signal('');
  readonly articleFileSize = signal('');
  readonly uploadProgress = signal<number | null>(null);
  readonly uploadStage = signal<'idle' | 'preparing' | 'transferring' | 'processing' | 'complete'>('idle');
  readonly uploadElapsedMs = signal<number | null>(null);
  private uploadEvents: EventSource | null = null;

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    videoLink: new FormControl('', { nonNullable: true }),
    videoUrl: new FormControl('', { nonNullable: true }),
    articleContent: new FormControl('', { nonNullable: true }),
    articleFileUrl: new FormControl('', { nonNullable: true }),
    instructions: new FormControl('', { nonNullable: true }),
    dueDate: new FormControl('', { nonNullable: true }),
    maxScore: new FormControl(20, {
      nonNullable: true,
      validators: [Validators.min(1), Validators.max(100)],
    }),
    passScore: new FormControl(70, {
      nonNullable: true,
      validators: [Validators.min(0), Validators.max(100)],
    }),
  });
  readonly formError = signal<string | null>(null);
  private formInitializedKey: string | null = null;

  constructor() {
    effect(() => {
      const courseId = this.courseId();
      if (courseId) this.courseStore.loadCourse(courseId);
    });

    // Editing retrieves the lesson by its actual id. A new-lesson route has no lesson id, so
    // no lesson GET is ever issued for it.
    effect(() => {
      const courseId = this.courseId();
      const lessonId = this.lessonId();
      if (!courseId || !lessonId) return;
      if (this.courseStore.courseState(courseId) !== 'ready') return;
      if (this.lessonState() !== 'idle') return;
      this.lessonState.set('loading');
      this.courseApi.getLesson(courseId, lessonId).subscribe({
        next: () => {
          const item = this.existingItem();
          if (!item) { this.lessonState.set('not-found'); return; }
          if (item.type !== 'quiz') { this.lessonState.set('ready'); return; }
          this.courseApi.getQuizPreview(courseId, lessonId).subscribe({
            next: (apiQuiz) => {
              const questions = apiQuiz.questions.map((question, questionIndex) => {
                const choices = question.choices.map((choice, choiceIndex) => ({
                  id: `choice-${questionIndex}-${choiceIndex}`,
                  label: String.fromCharCode(65 + choiceIndex),
                  text: choice,
                }));
                return {
                  id: `question-${questionIndex}`,
                  prompt: question.question,
                  imageUrl: null,
                  points: 1,
                  choices,
                  correctChoiceId: choices.find((choice) => choice.text === question.correctAnswer)?.id ?? null,
                };
              });
              this.loadedQuiz.set({
                id: apiQuiz.id,
                title: apiQuiz.name,
                courseTitle: this.course()?.title ?? '',
                durationSeconds: 1800,
                questions,
              });
              this.lessonState.set('ready');
            },
            error: () => this.lessonState.set('error'),
          });
        },
        error: (error: unknown) => {
          this.lessonState.set(
            error instanceof HttpErrorResponse && error.status === 404 ? 'not-found' : 'error',
          );
        },
      });
    });

    effect(() => {
      const state = this.viewState();
      const key = `${this.courseId()}|${this.sectionId()}|${this.lessonId() ?? 'new'}`;
      if ((state === 'ready-create' || state === 'ready-edit') && this.formInitializedKey !== key) {
        this.formInitializedKey = key;
        this.initialize();
      }
    });
  }

  private initialize(): void {
    const type = this.editorType();
    const item = this.existingItem();
    const lecture = this.lecture();
    const course = this.course();

    if (type === 'quiz') {
      const loadedQuiz = this.loadedQuiz();
      if (loadedQuiz) {
        this.quizService.loadQuiz(loadedQuiz);
      } else if (item?.quiz) {
        this.quizService.loadQuiz(item.quiz);
      } else {
        const title = item?.title ?? `اختبار ${lecture?.title ?? 'الدرس'}`;
        this.quizService.startNewQuiz(
          title,
          course?.title ?? '',
          TYPE_META.quiz.defaultDuration,
        );
      }
    }


    if (type === 'video' && item?.videoUrl) {
      if (item.videoUrl.startsWith('blob:')) {
        this.videoMode.set('upload');
        this.videoFileName.set(item.fileName ?? 'فيديو مرفوع');
        this.videoFileSize.set(item.fileSize ?? '');
      } else {
        this.videoMode.set('link');
      }
    }
    if (type === 'article' && item?.fileUrl) {
      this.articleFileName.set(item.fileName ?? 'ملف PDF مرفق');
      this.articleFileSize.set(item.fileSize ?? '');
    }

    const linkedVideoUrl =
      type === 'video' && item?.videoUrl && !item.videoUrl.startsWith('blob:') ? item.videoUrl : '';

    this.form.reset({
      title: item?.title ?? (type === 'quiz' ? `اختبار ${lecture?.title ?? 'الدرس'}` : ''),
      description: item?.description && item.description !== item.title ? item.description : '',
      videoLink: item?.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : linkedVideoUrl,
      videoUrl: item?.videoUrl ?? '',
      articleContent: item?.articleContent ?? '',
      articleFileUrl: item?.fileUrl ?? '',
      instructions: item?.instructions ?? '',
      dueDate: item?.dueDate ?? '',
      maxScore: item?.maxScore ?? 20,
      passScore: item?.passScore ?? 70,
    });
  }

  setVideoMode(mode: VideoSourceMode): void {
    this.videoMode.set(mode);
    this.formError.set(null);
  }

  videoLinkIsInvalid(): boolean {
    if (this.videoMode() !== 'link') return false;
    const value = this.form.controls.videoLink.value.trim();
    return !!value && parseVideoLink(value).kind === 'invalid';
  }

  videoPreview(): ParsedVideoLink | null {
    if (this.videoMode() === 'upload') {
      const url = this.form.controls.videoUrl.value;
      return url ? { kind: 'file', url } : null;
    }
    const parsed = parseVideoLink(this.form.controls.videoLink.value);
    return parsed.kind === 'invalid' ? null : parsed;
  }

  onVideoFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.acceptVideoFile(file);
    input.value = '';
  }

  onVideoDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.acceptVideoFile(file);
  }

  onVideoDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  acceptVideoFile(file: File): void {
    if (!file.type.startsWith('video/')) {
      this.formError.set('اختر ملف فيديو (MP4 أو WebM أو MOV).');
      return;
    }
    this.formError.set(null);
    this.videoFile.set(file);
    this.form.controls.videoUrl.setValue(URL.createObjectURL(file));
    this.videoFileName.set(file.name);
    this.videoFileSize.set(formatBytes(file.size));
  }

  removeVideoFile(): void {
    this.videoFile.set(null);
    this.form.controls.videoUrl.setValue('');
    this.videoFileName.set('');
    this.videoFileSize.set('');
  }

  onPdfFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.acceptPdfFile(file);
    input.value = '';
  }

  onPdfDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.acceptPdfFile(file);
  }

  onPdfDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  acceptPdfFile(file: File): void {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.formError.set('اختر ملف PDF لإرفاقه.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.formError.set('يجب ألا يتجاوز حجم ملف PDF 10 ميجابايت.');
      return;
    }
    this.formError.set(null);
    this.articleFile.set(file);
    this.form.controls.articleFileUrl.setValue(URL.createObjectURL(file));
    this.articleFileName.set(file.name);
    this.articleFileSize.set(formatBytes(file.size));
  }

  removeArticleFile(): void {
    this.articleFile.set(null);
    this.form.controls.articleFileUrl.setValue('');
    this.articleFileName.set('');
    this.articleFileSize.set('');
  }

  onHomeworkFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))) {
      this.formError.set('يجب أن يكون ملف الواجب بصيغة PDF.');
    } else if (file && file.size > 10 * 1024 * 1024) {
      this.formError.set('يجب ألا يتجاوز حجم ملف PDF 10 ميجابايت.');
    } else {
      this.homeworkFile.set(file);
      this.formError.set(null);
    }
    input.value = '';
  }

  save(): void {
    const title = this.form.controls.title.value.trim();
    if (!title) {
      this.form.controls.title.setErrors({ required: true });
      this.form.markAllAsTouched();
      this.formError.set('يرجى إدخال عنوان للدرس قبل الحفظ.');
      return;
    }

    const course = this.course();
    if (!course || !this.section()) return;

    const description = this.form.controls.description.value.trim() || undefined;
    const type = this.editorType();
    if (type === 'quiz') {
      const problem = this.validateQuiz();
      if (problem) {
        this.formError.set(problem);
        return;
      }

      this.quizService.updateTitle(title);
      const quiz = structuredClone(this.quizService.quiz());
      quiz.title = title;
      quiz.courseTitle = course.title;
      this.persist(course.id, {
        type: 'quiz',
        title,
        description,
        duration: TYPE_META.quiz.defaultDuration,
        questionCount: quiz.questions.length,
        passScore: this.form.controls.passScore.value,
        status: 'Published',
        quiz,
      });
      return;
    }

    if (type === 'video') {
      const video = this.collectVideo();
      if ('error' in video) {
        this.formError.set(video.error);
        return;
      }

      this.persist(course.id, {
        type: 'video',
        title,
        description,
        duration: TYPE_META.video.defaultDuration,
        videoId: video.videoId,
        videoUrl: video.videoUrl,
        fileName: video.fileName,
        fileSize: video.fileSize,
        status: 'Published',
      });
      return;
    }

    if (type === 'homework') {
      if (!this.isEditing() && !this.homeworkFile()) {
        this.formError.set('يرجى إرفاق ملف PDF للواجب قبل الحفظ.');
        return;
      }
      const instructions = this.form.controls.instructions.value.trim();
      const dueDate = this.form.controls.dueDate.value.trim();

      this.persist(course.id, {
        type: 'homework',
        title,
        description,
        duration: TYPE_META.homework.defaultDuration,
        instructions: instructions || undefined,
        dueDate: dueDate || undefined,
        maxScore: Math.max(1, Math.round(this.form.controls.maxScore.value || 20)),
        status: 'Published',
      });
      return;
    }

    if (!this.isEditing() && !this.articleFile()) {
      this.formError.set('يرجى إرفاق ملف PDF قبل حفظ درس المرفق.');
      return;
    }

    this.persist(course.id, {
      type: 'article',
      title,
      description,
      duration: TYPE_META.article.defaultDuration,
      fileUrl: this.form.controls.articleFileUrl.value,
      fileName: this.articleFileName() || undefined,
      fileSize: this.articleFileSize() || undefined,
      status: 'Published',
    });
  }

  private collectVideo():
    | { videoId?: string; videoUrl?: string; fileName?: string; fileSize?: string }
    | { error: string } {
    if (this.videoMode() === 'upload') {
      const url = this.form.controls.videoUrl.value;
      if (!url) return { error: 'اختر ملف فيديو لرفعه.' };
      return {
        videoUrl: url,
        fileName: this.videoFileName() || undefined,
        fileSize: this.videoFileSize() || undefined,
      };
    }

    const parsed = parseVideoLink(this.form.controls.videoLink.value);
    if (parsed.kind === 'youtube') return { videoId: parsed.id };
    if (parsed.kind === 'file') return { videoUrl: parsed.url };
    return { error: 'الصق رابط يوتيوب أو رابط فيديو مباشر ينتهي بـ .mp4 أو .webm.' };
  }

  cancel(): void {
    const courseId = this.courseId();
    void this.router.navigate(
      courseId ? ['/instructor-portal', 'courses', courseId] : ['/instructor-portal', 'courses'],
    );
  }

  private validateQuiz(): string | null {
    const quiz = this.quizService.quiz();
    if (!quiz.questions.length) return 'أضف سؤالاً واحداً على الأقل لهذا الاختبار.';

    const missingContent = quiz.questions.findIndex((question) => !question.prompt.trim());
    if (missingContent !== -1) {
      return `السؤال رقم ${missingContent + 1} يحتاج إلى نص أو صورة.`;
    }

    const missingChoices = quiz.questions.findIndex((question) => question.choices.length < 2 || question.choices.some((choice) => !choice.text.trim()));
    if (missingChoices !== -1) return `السؤال رقم ${missingChoices + 1} يحتاج إلى خيارين مكتملين على الأقل.`;

    const missingAnswer = quiz.questions.findIndex((question) => !question.correctChoiceId || !question.choices.some((choice) => choice.id === question.correctChoiceId && choice.text.trim()));
    if (missingAnswer !== -1) {
      return `حدّد الإجابة الصحيحة للسؤال رقم ${missingAnswer + 1}.`;
    }

    return null;
  }

  private persist(courseId: string, input: CreateLessonItemInput): void {
    // Use the resolved section, which may be the empty section reconstructed from the route.
    const section = this.section();
    const lessonContainer = section?.lectures[0];
    const sectionId = section?.id ?? '';
    if (!sectionId) { this.formError.set('اختر قسماً صالحاً للكورس قبل الحفظ.'); return; }
    if (!lessonContainer) return;

    const existing = this.existingItem();
    const position = existing
      ? lessonContainer.items.findIndex((entry) => entry.id === existing.id) + 1
      : lessonContainer.items.length + 1;
    const description = input.description?.trim() || input.instructions?.trim() || input.title;

    if (existing) {
      this.courseStore.updateLesson(courseId, existing.id, { name: input.title, description, sectionId, position }).subscribe({
        next: () => {
          if (input.type === 'quiz' && input.quiz) {
            const questions = input.quiz.questions.map((question) => ({
              question: question.prompt.trim(),
              choices: question.choices.map((choice) => choice.text.trim()),
              correctAnswer: question.choices.find((choice) => choice.id === question.correctChoiceId)?.text.trim() ?? '',
            }));
            this.courseStore.updateQuiz(courseId, existing.id, { questions }).subscribe({
              next: () => this.notifyAndReturn(`تم تحديث الاختبار «${input.title}» وحفظ ${questions.length} سؤال.`),
              error: () => this.formError.set(this.courseStore.error() ?? 'تم حفظ بيانات الدرس، ولكن تعذر تحديث أسئلة الاختبار.'),
            });
            return;
          }

          const replacementFile = input.type === 'video' ? this.videoFile()
            : input.type === 'article' ? this.articleFile()
            : input.type === 'homework' ? this.homeworkFile() : null;
          if (replacementFile) {
            const apiType = input.type === 'video' ? 'TUTORIAL' : input.type === 'article' ? 'ATTACHMENT' : 'HOMEWORK';
            this.uploadMaterialFile(courseId, existing.id, sectionId, position, input, description, replacementFile, apiType);
            return;
          }

          if (input.type === 'video') {
            const replacementUrl = input.videoId
              ? `https://www.youtube.com/watch?v=${input.videoId}`
              : input.videoUrl ?? '';
            const currentUrl = existing.videoId
              ? `https://www.youtube.com/watch?v=${existing.videoId}`
              : existing.videoUrl ?? '';
            if (replacementUrl && replacementUrl !== currentUrl) {
              this.courseStore.replaceTutorialMaterial(courseId, existing.id, replacementUrl).subscribe({
                next: () => this.notifyAndReturn(`تم تحديث «${input.title}» واستبدال الفيديو الخاص به.`),
                error: () => this.formError.set(this.courseStore.error() ?? 'تعذر استبدال هذا الفيديو.'),
              });
              return;
            }
          }
          this.notifyAndReturn(`تم تحديث «${input.title}».`);
        },
        error: () => this.formError.set(this.courseStore.error() ?? 'تعذر تحديث هذا الدرس.'),
      });
      return;
    }

    if (input.type === 'quiz') {
      const quiz = input.quiz;
      if (!quiz) { this.formError.set('محتوى الاختبار غير مكتمل.'); return; }
      const questions = quiz.questions.map((question) => ({
        question: question.prompt.trim(),
        choices: question.choices.map((choice) => choice.text.trim()),
        correctAnswer: question.choices.find((choice) => choice.id === question.correctChoiceId)?.text.trim() ?? '',
      }));
      this.courseStore.createQuiz(courseId, {
        name: input.title,
        description,
        sectionId,
        position,
        questions,
      }).subscribe({
        next: () => this.notifyAndReturn(`تم إنشاء درس الاختبار «${input.title}».`),
        error: () => this.formError.set(this.courseStore.error() ?? 'تعذر إنشاء درس الاختبار.'),
      });
      return;
    }

    if (input.type === 'video' && input.videoId) {
      this.courseStore.createLesson(courseId, { name: input.title, description, type: 'TUTORIAL', sectionId, position, youtubeUrl: `https://www.youtube.com/watch?v=${input.videoId}` }).subscribe({
        next: () => this.notifyAndReturn(`تمت إضافة فيديو الشرح «${input.title}».`),
        error: () => this.formError.set(this.courseStore.error() ?? 'تعذر إنشاء فيديو الشرح.'),
      });
      return;
    }

    const file = input.type === 'video' ? this.videoFile()
      : input.type === 'article' ? this.articleFile()
      : input.type === 'homework' ? this.homeworkFile() : null;
    if (!file) {
      this.formError.set('اختر الملف الخاص بهذا الدرس قبل الحفظ.');
      return;
    }
    const apiType = input.type === 'video' ? 'TUTORIAL'
      : input.type === 'article' ? 'ATTACHMENT' : 'HOMEWORK';

    this.uploadMaterialFile(courseId, undefined, sectionId, position, input, description, file, apiType);
  }


  private uploadMaterialFile(
    courseId: string,
    lessonId: string | undefined,
    sectionId: string,
    position: number,
    input: CreateLessonItemInput,
    description: string,
    file: File,
    apiType: 'TUTORIAL' | 'ATTACHMENT' | 'HOMEWORK',
  ): void {
    this.uploadStage.set('preparing');
    this.uploadProgress.set(0);
    this.uploadElapsedMs.set(null);
    this.courseStore.createUploadIntent({
      fileName: file.name,
      contentType: file.type || (apiType === 'TUTORIAL' ? 'video/mp4' : 'application/pdf'),
      sizeBytes: file.size,
      courseId,
      type: apiType,
      lessonName: input.title,
      lessonDescription: description,
      sectionId,
      position,
      ...(lessonId ? { lessonId } : {}),
    }, crypto.randomUUID()).subscribe({
      next: (intent) => this.transferAndAwaitConfirmation(intent, file, input.title),
      error: () => {
        this.uploadStage.set('idle');
        this.uploadProgress.set(null);
        this.formError.set(this.courseStore.error() ?? 'تعذر تجهيز رفع ملف الدرس.');
      },
    });
  }

  private transferAndAwaitConfirmation(
    intent: { uploadId: string; presignedUrl: string; method: string; requiredHeaders: Record<string, string> },
    file: File,
    lessonTitle: string,
  ): void {
    // Non-browser test/SSR runtimes may not expose EventSource. Keep the direct upload
    // functional there; real browsers use the authenticated SSE confirmation stream.
    if (typeof EventSource === 'undefined') {
      this.uploadStage.set('transferring');
      fetch(intent.presignedUrl, {
        method: intent.method || 'PUT',
        headers: intent.requiredHeaders,
        body: file,
      }).then((response) => {
        if (!response.ok) throw new Error('فشل رفع الملف (' + response.status + ').');
        this.uploadProgress.set(100);
        this.uploadStage.set('processing');
      }).catch((error: unknown) => {
        this.uploadStage.set('idle');
        this.formError.set(error instanceof Error ? error.message : 'تعذر رفع ملف هذا الدرس.');
      });
      return;
    }

    this.uploadEvents?.close();
    const events = new EventSource(`/api/v1/uploads/${encodeURIComponent(intent.uploadId)}/events`, {
      withCredentials: true,
    });
    this.uploadEvents = events;
    events.addEventListener('upload-progress', (rawEvent: Event) => {
      const message = rawEvent as MessageEvent<string>;
      let update: { status: string; elapsedMillis?: number; lessonId?: string };
      try {
        update = JSON.parse(message.data) as typeof update;
      } catch {
        return;
      }
      if (update.status === 'PRESIGNED') return;
      if (update.status === 'CONFIRMED') {
        this.uploadStage.set('complete');
        this.uploadProgress.set(100);
        this.uploadElapsedMs.set(update.elapsedMillis ?? 0);
        events.close();
        this.uploadEvents = null;
        this.notifyAndReturn(`تم رفع «${lessonTitle}» وهو جاهز الآن. تم تأكيد التخزين خلال ${this.formatElapsed(update.elapsedMillis ?? 0)}.`);
      }
    });
    events.onerror = () => {
      if (events.readyState === EventSource.CLOSED && this.uploadStage() !== 'complete') {
        this.formError.set('انقطع الاتصال بمتابعة حالة الرفع. قد يكون الملف لا يزال قيد المعالجة؛ يرجى تحديث الكورس بعد لحظات.');
      }
    };

    this.uploadStage.set('transferring');
    const request = new XMLHttpRequest();
    request.open(intent.method || 'PUT', intent.presignedUrl);
    for (const [name, value] of Object.entries(intent.requiredHeaders)) request.setRequestHeader(name, value);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) this.uploadProgress.set(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        events.close();
        this.uploadEvents = null;
        this.uploadStage.set('idle');
        this.formError.set(`فشل رفع الملف (${request.status}).`);
        return;
      }
      this.uploadProgress.set(100);
      this.uploadStage.set('processing');
    };
    request.onerror = () => {
      events.close();
      this.uploadEvents = null;
      this.uploadStage.set('idle');
      this.formError.set('حدث خطأ في الشبكة أثناء رفع الملف. يرجى المحاولة مرة أخرى.');
    };
    request.onabort = () => {
      events.close();
      this.uploadEvents = null;
      this.uploadStage.set('idle');
      this.formError.set('تم إلغاء عملية الرفع.');
    };
    request.send(file);
  }

  formatElapsed(milliseconds: number): string {
    if (milliseconds < 1000) return `${milliseconds} مللي ثانية`;
    return `${(milliseconds / 1000).toFixed(1)} ثانية`;
  }

  private notifyAndReturn(notice: string): void {
    const courseId = this.courseId();
    void this.router.navigate(
      courseId ? ['/instructor-portal', 'courses', courseId] : ['/instructor-portal', 'courses'],
      { queryParams: { notice } },
    );
  }
}
