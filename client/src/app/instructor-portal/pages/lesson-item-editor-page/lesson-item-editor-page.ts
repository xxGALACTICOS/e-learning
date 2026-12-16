import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
import { Course } from '../../../courses/models/course.model';
import { CourseApiService } from '../../../courses/services/course-api.service';
import { nextLessonPosition } from '../../../courses/services/course-api.adapter';
import { CourseService, CreateLessonItemInput } from '../../../courses/services/course.service';
import { Lecture } from '../../../lectures/models/lecture.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';
import { LessonEditorType, LessonItem } from '../../../lessons/models/lesson.model';
import { QuizDurationControl } from '../../../quiz/components/quiz-duration-control/quiz-duration-control';
import { QuizWorkspace } from '../../../quiz/components/quiz-workspace/quiz-workspace';
import { QuizService } from '../../../quiz/services/quiz.service';
import type { Quiz } from '../../../quiz/models/quiz.model';
import { PortalBreadcrumbs } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import type { PortalBreadcrumb } from '../../components/portal-breadcrumbs/portal-breadcrumbs';

type VideoSourceMode = 'link' | 'upload';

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
  if (bytes < 1024) return `${bytes} B`;

  const units = ['KB', 'MB', 'GB'];
  let value = bytes;
  let unit = -1;
  do {
    value /= 1024;
    unit += 1;
  } while (value >= 1024 && unit < units.length - 1);

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

function formatSaveError(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const payload = (error as { error?: unknown }).error;
    const record = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
    const backendMessage =
      (typeof record?.['message'] === 'string' && record['message']) ||
      (typeof record?.['detail'] === 'string' && record['detail']) ||
      (typeof record?.['title'] === 'string' && record['title']) ||
      (typeof payload === 'string' && payload.trim());
    if (backendMessage) return backendMessage;

    const status = (error as { status?: number }).status;
    if (status === 0) return 'The storage upload was blocked. Check the S3 CORS settings and try again.';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Could not save this lesson. Please try again.';
}

const TYPE_META: Record<
  LessonEditorType,
  { label: string; icon: string; defaultDuration: number }
> = {
  quiz: { label: 'Quiz', icon: 'heroClipboardDocumentCheckMicro', defaultDuration: 30 },
  video: { label: 'Video', icon: 'heroVideoCameraMicro', defaultDuration: 10 },
  article: { label: 'Article', icon: 'heroDocumentTextMicro', defaultDuration: 8 },
  homework: { label: 'Homework', icon: 'heroInboxArrowDownMicro', defaultDuration: 1 },
};

function toEditorType(value: string | null | undefined): LessonEditorType {
  if (value === 'quiz') return 'quiz';
  if (value === 'homework') return 'homework';
  if (value === 'article' || value === 'pdf') return 'article';
  return 'video';
}

@Component({
  selector: 'app-lesson-item-editor-page',
  imports: [ReactiveFormsModule, NgIcon, QuizWorkspace, QuizDurationControl, PortalBreadcrumbs],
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
export class LessonItemEditorPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly quizService = inject(QuizService);
  private readonly api = inject(CourseApiService);
  private readonly portalService = inject(InstructorPortalService);
  private videoFile: File | null = null;
  private pdfFile: File | null = null;
  private initialized = false;

  readonly saving = signal(false);
  private get isAdminStudio(): boolean { return this.router.url.startsWith('/admin/'); }
  private studioUrl(courseId: string): string[] { return this.isAdminStudio ? ['/admin', 'courses', courseId, 'studio'] : ['/instructor-portal', 'courses', courseId]; }

  readonly courseId = toSignal(this.route.paramMap.pipe(map((params) => params.get('courseId'))), {
    initialValue: this.route.snapshot.paramMap.get('courseId'),
  });
  readonly lectureId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('lectureId'))),
    { initialValue: this.route.snapshot.paramMap.get('lectureId') },
  );
  readonly lessonId = toSignal(this.route.paramMap.pipe(map((params) => params.get('lessonId'))), {
    initialValue: this.route.snapshot.paramMap.get('lessonId'),
  });
  private readonly typeParam = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('type'))),
    { initialValue: this.route.snapshot.paramMap.get('type') },
  );
  private readonly sectionParam = this.route.snapshot.queryParamMap.get('section');
  private readonly folderParam = this.route.snapshot.queryParamMap.get('folder');

  readonly course = computed(() => {
    const id = this.courseId();
    return id ? (this.courseService.getCourseById(id) ?? null) : null;
  });
  readonly lecture = computed(() => {
    const lectureId = this.lectureId();
    if (!lectureId) return null;
    for (const section of this.course()?.sections ?? []) {
      const lecture = section.lectures.find((entry) => entry.id === lectureId);
      if (lecture) return lecture;
    }
    return null;
  });
  readonly existingItem = computed<LessonItem | null>(() => {
    const lessonId = this.lessonId();
    if (!lessonId) return null;
    return this.lecture()?.items.find((item) => item.id === lessonId) ?? null;
  });

  readonly editorType = computed<LessonEditorType>(() => {
    const item = this.existingItem();
    if (item) return toEditorType(item.type);
    return toEditorType(this.typeParam());
  });
  readonly typeMeta = computed(() => TYPE_META[this.editorType()]);
  readonly isEditing = computed(() => !!this.existingItem());
  readonly notFound = computed(
    () => !this.course() || !this.lecture() || (!!this.lessonId() && !this.existingItem()),
  );

  readonly breadcrumbs = computed<PortalBreadcrumb[]>(() => {
    const courseId = this.courseId();
    const items: PortalBreadcrumb[] = [{ label: 'Courses', link: this.isAdminStudio ? '/admin/courses' : '/instructor-portal/courses' }];
    if (courseId) {
      items.push({
        label: this.course()?.title ?? 'Course',
        link: this.isAdminStudio ? `/admin/courses/${courseId}/studio` : `/instructor-portal/courses/${courseId}`,
      });
    }
    const lecture = this.lecture();
    if (lecture) items.push({ label: lecture.title });
    items.push({
      label: `${this.isEditing() ? 'Edit' : 'New'} ${this.typeMeta().label.toLowerCase()}`,
    });
    return items;
  });

  readonly questions = this.quizService.questions;
  readonly totalPoints = this.quizService.totalPoints;

  readonly videoMode = signal<VideoSourceMode>('link');
  readonly videoFileName = signal('');
  readonly videoFileSize = signal('');
  readonly articleFileName = signal('');
  readonly articleFileSize = signal('');

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    duration: new FormControl(TYPE_META.video.defaultDuration, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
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

  async ngOnInit(): Promise<void> {
    const courseId = this.courseId();
    if (courseId && !this.course()) {
      await this.portalService.loadCourse(courseId);
    }
    if (this.initialized) return;
    this.initialized = true;
    await this.initialize();
  }

  private async initialize(): Promise<void> {
    const type = this.editorType();
    const item = this.existingItem();
    const lecture = this.lecture();
    const course = this.course();
    const meta = TYPE_META[type];

    if (type === 'quiz') {
      if (item?.quiz) {
        this.quizService.loadQuiz(item.quiz);
      } else if (item && course) {
        try {
          const response = await this.api.getQuizForEdit(course.id, item.id);
          const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
          const quiz: Quiz = {
            id: response.id,
            title: item.title ?? response.name,
            courseTitle: course.title,
            durationSeconds: Math.max(1, item.duration ?? meta.defaultDuration) * 60,
            questions: (response.questions ?? []).map((question, questionIndex) => {
              const choices = question.choices.map((text, choiceIndex) => ({
                id: `api-${item.id}-q-${questionIndex}-c-${choiceIndex}`,
                label: labels[choiceIndex] ?? String(choiceIndex + 1),
                text,
              }));
              const correctChoiceId =
                choices.find((choice) => choice.text === question.correctAnswer)?.id ?? null;
              return {
                id: `api-${item.id}-q-${questionIndex}`,
                prompt: question.question,
                imageUrl: null,
                points: 1,
                choices,
                correctChoiceId,
              };
            }),
          };
          this.quizService.loadQuiz(quiz);
        } catch {
          const title = item.title ?? `${lecture?.title ?? 'Lesson'} quiz`;
          this.quizService.startNewQuiz(
            title,
            course.title,
            item.duration ?? TYPE_META.quiz.defaultDuration,
          );
        }
      } else {
        const title = item?.title ?? `${lecture?.title ?? 'Lesson'} quiz`;
        this.quizService.startNewQuiz(
          title,
          course?.title ?? '',
          item?.duration ?? TYPE_META.quiz.defaultDuration,
        );
      }
    }

    const quizDuration = Math.max(1, Math.round(this.quizService.quiz().durationSeconds / 60));
    const duration = type === 'quiz' ? quizDuration : (item?.duration ?? meta.defaultDuration);

    if (type === 'video' && item?.videoUrl) {
      if (item.videoUrl.startsWith('blob:')) {
        this.videoMode.set('upload');
        this.videoFileName.set(item.fileName ?? 'Uploaded video');
        this.videoFileSize.set(item.fileSize ?? '');
      } else {
        this.videoMode.set('link');
      }
    } else if (type === 'video' && item?.uploaded) {
      this.videoMode.set('upload');
      this.videoFileName.set(item.fileName ?? 'Uploaded video');
    }
    if (type === 'article' && item?.fileUrl) {
      this.articleFileName.set(item.fileName ?? 'Attached PDF');
      this.articleFileSize.set(item.fileSize ?? '');
    }

    const linkedVideoUrl =
      type === 'video' && item?.videoUrl && !item.videoUrl.startsWith('blob:') ? item.videoUrl : '';

    this.form.reset({
      title: item?.title ?? (type === 'quiz' ? `${lecture?.title ?? 'Lesson'} quiz` : ''),
      duration,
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

  syncQuizDuration(): void {
    const parsed = Number(this.form.controls.duration.value);
    if (!Number.isFinite(parsed)) return;
    this.quizService.setDurationMinutes(parsed);
  }

  setDurationMinutes(minutes: number): void {
    const safe = Math.min(240, Math.max(1, Math.round(minutes)));
    this.form.controls.duration.setValue(safe, { emitEvent: false });
    this.quizService.setDurationMinutes(safe);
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
      this.formError.set('Choose a video file (MP4, WebM or MOV).');
      return;
    }
    this.formError.set(null);
    this.videoFile = file;
    this.form.controls.videoUrl.setValue(URL.createObjectURL(file));
    this.videoFileName.set(file.name);
    this.videoFileSize.set(formatBytes(file.size));
  }

  removeVideoFile(): void {
    this.videoFile = null;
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
      this.formError.set('Choose a PDF file to attach.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.formError.set('PDFs must be 10 MB or smaller.');
      return;
    }
    this.formError.set(null);
    this.pdfFile = file;
    this.form.controls.articleFileUrl.setValue(URL.createObjectURL(file));
    this.articleFileName.set(file.name);
    this.articleFileSize.set(formatBytes(file.size));
  }

  removeArticleFile(): void {
    this.pdfFile = null;
    this.form.controls.articleFileUrl.setValue('');
    this.articleFileName.set('');
    this.articleFileSize.set('');
  }

  async save(): Promise<void> {
    const title = this.form.controls.title.value.trim();
    if (!title) {
      this.form.controls.title.setErrors({ required: true });
      this.form.markAllAsTouched();
      this.formError.set('Give this lesson a title before saving.');
      return;
    }

    const course = this.course();
    const lecture = this.lecture();
    if (!course || !lecture) return;

    if (course.source === 'api') {
      await this.saveRemote(course, lecture, title);
      return;
    }

    const type = this.editorType();
    if (type === 'quiz') {
      this.syncQuizDuration();
      const problem = this.validateQuiz();
      if (problem) {
        this.formError.set(problem);
        return;
      }

      this.quizService.updateTitle(title);
      const quiz = structuredClone(this.quizService.quiz());
      quiz.title = title;
      quiz.courseTitle = course.title;
      this.persist(course.id, lecture.id, {
        type: 'quiz',
        title,
        duration: Math.max(1, Math.round(quiz.durationSeconds / 60)),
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

      this.persist(course.id, lecture.id, {
        type: 'video',
        title,
        duration: Math.max(1, Math.round(this.form.controls.duration.value || 10)),
        videoId: video.videoId,
        videoUrl: video.videoUrl,
        fileName: video.fileName,
        fileSize: video.fileSize,
        status: 'Published',
      });
      return;
    }

    if (type === 'homework') {
      const instructions = this.form.controls.instructions.value.trim();
      const dueDate = this.form.controls.dueDate.value.trim();

      this.persist(course.id, lecture.id, {
        type: 'homework',
        title,
        duration: 1,
        instructions: instructions || undefined,
        dueDate: dueDate || undefined,
        maxScore: Math.max(1, Math.round(this.form.controls.maxScore.value || 20)),
        status: 'Published',
      });
      return;
    }

    const content = this.form.controls.articleContent.value.trim();
    const pdfUrl = this.form.controls.articleFileUrl.value;
    if (!content && !pdfUrl) {
      this.formError.set('Write the article content or attach a PDF before saving.');
      return;
    }

    this.persist(course.id, lecture.id, {
      type: 'article',
      title,
      duration: Math.max(1, Math.round(this.form.controls.duration.value || 10)),
      articleContent: content || undefined,
      fileUrl: pdfUrl || '',
      fileName: pdfUrl ? this.articleFileName() || undefined : undefined,
      fileSize: pdfUrl ? this.articleFileSize() || undefined : undefined,
      status: 'Published',
    });
  }

  private collectVideo():
    | { videoId?: string; videoUrl?: string; fileName?: string; fileSize?: string }
    | { error: string } {
    if (this.videoMode() === 'upload') {
      const url = this.form.controls.videoUrl.value;
      if (!url) return { error: 'Choose a video file to upload.' };
      return {
        videoUrl: url,
        fileName: this.videoFileName() || undefined,
        fileSize: this.videoFileSize() || undefined,
      };
    }

    const parsed = parseVideoLink(this.form.controls.videoLink.value);
    if (parsed.kind === 'youtube') return { videoId: parsed.id };
    if (parsed.kind === 'file') return { videoUrl: parsed.url };
    return { error: 'Paste a YouTube link or a direct video link ending in .mp4 or .webm.' };
  }

  cancel(): void {
    const courseId = this.courseId();
    const queryParams = this.folderParam ? { folder: this.folderParam } : undefined;
    void this.router.navigate(
      courseId ? this.studioUrl(courseId) : (this.isAdminStudio ? ['/admin', 'courses'] : ['/instructor-portal', 'courses']),
      queryParams ? { queryParams } : {},
    );
  }

  private validateQuiz(): string | null {
    const quiz = this.quizService.quiz();
    if (!quiz.questions.length) return 'Add at least one question to this quiz.';

    const missingContent = quiz.questions.findIndex(
      (question) => !question.prompt.trim() && !question.imageUrl,
    );
    if (missingContent !== -1) {
      return `Question ${missingContent + 1} needs a prompt or an image.`;
    }

    const missingAnswer = quiz.questions.findIndex((question) => !question.correctChoiceId);
    if (missingAnswer !== -1) {
      return `Mark the correct answer for question ${missingAnswer + 1}.`;
    }

    return null;
  }

  private persist(courseId: string, lectureId: string, input: CreateLessonItemInput): void {
    const item = this.existingItem();
    if (item) {
      this.courseService.updateLessonItem(courseId, lectureId, item.id, input);
      this.notifyAndReturn(`Updated "${input.title}".`);
      return;
    }

    const section = this.sectionParam;
    const sectionExists =
      !!section && !!this.lecture()?.sections?.some((entry) => entry.id === section);
    const created = this.courseService.addLessonItem(courseId, lectureId, {
      ...input,
      sectionId: sectionExists ? section : undefined,
    });
    if (!created) {
      this.formError.set('This lesson could not be saved.');
      return;
    }
    this.notifyAndReturn(`Added "${created.title}".`);
  }

  private async saveRemote(course: Course, lecture: Lecture, title: string): Promise<void> {
    const type = this.editorType();
    this.formError.set(null);
    this.saving.set(true);
    const courseId = course.id;
    const sectionName = lecture.title;
    const published = true;
    const existing = this.existingItem();
    const description = existing?.description?.trim() || `${title}`;
    const position = existing ? this.positionOf(course, existing.id) : nextLessonPosition(course);

    try {
      if (type === 'homework') {
        const content = JSON.stringify({
          instructions: this.form.controls.instructions.value.trim(),
          dueDate: this.form.controls.dueDate.value || null,
          maxScore: this.form.controls.maxScore.value,
        });
        if (!this.form.controls.instructions.value.trim()) {
          this.formError.set('Add the homework instructions before saving.');
          return;
        }
        if (existing) {
          await this.api.updateLesson(courseId, existing.id, { name: title, description, position, published, content });
        } else {
          await this.api.createLinkLesson(courseId, { name: title, description, type: 'HOMEWORK', sectionName, position, content, published });
        }
        await this.finishRemote(courseId, `Saved "${title}".`);
        return;
      }

      if (type === 'quiz') {
        this.syncQuizDuration();
        const problem = this.validateQuiz();
        if (problem) {
          this.formError.set(problem);
          return;
        }
        const quiz = this.quizService.quiz();
        const questions = quiz.questions.map((question) => {
          const choices = question.choices.map((choice) => choice.text.trim()).filter(Boolean);
          if (choices.length < 2) {
            throw new Error('Each question needs at least two answer choices.');
          }
          const correct = question.choices.find((choice) => choice.id === question.correctChoiceId);
          const correctAnswer = correct?.text.trim();
          if (!correctAnswer) {
            throw new Error('Mark the correct answer for every question.');
          }
          return {
            question: question.prompt.trim(),
            choices,
            correctAnswer,
          };
        });
        if (existing) {
          await this.api.updateQuiz(courseId, existing.id, {
            name: title,
            description,
            position,
            published,
            questions,
          });
        } else {
          const created = await this.api.createQuiz(courseId, {
            name: title,
            description,
            sectionName,
            position,
            questions,
          });
          if (!published && created.lessonId) {
            await this.api.updateLesson(courseId, created.lessonId, { published: false });
          }
        }
        await this.finishRemote(courseId, `Saved "${title}".`);
        return;
      }

      if (type === 'video') {
        if (this.videoMode() === 'upload') {
          if (this.videoFile) {
            await this.uploadLessonFile(
              courseId,
              sectionName,
              'TUTORIAL',
              title,
              description,
              this.videoFile,
              position,
              published,
              existing?.id,
            );
          } else if (existing && (existing.videoUrl || existing.uploaded)) {
            await this.api.updateLesson(courseId, existing.id, {
              name: title,
              position,
              published,
            });
          } else {
            this.formError.set('Choose a video file to upload.');
            return;
          }
        } else {
          const video = this.collectVideo();
          if ('error' in video) {
            this.formError.set(video.error);
            return;
          }
          const externalUrl = video.videoUrl ?? (video.videoId ? `https://www.youtube.com/watch?v=${video.videoId}` : '');
          if (!externalUrl) {
            this.formError.set('Paste a YouTube link or a direct video link ending in .mp4 or .webm.');
            return;
          }
          if (existing) {
            await this.api.updateLesson(courseId, existing.id, {
              name: title,
              position,
              published,
              externalUrl,
            });
          } else {
            await this.api.createLinkLesson(courseId, {
              name: title,
              description,
              type: 'TUTORIAL',
              sectionName,
              position,
              externalUrl,
              published,
            });
          }
        }
        await this.finishRemote(courseId, `Saved "${title}".`);
        return;
      }

      // Article / PDF attachment.
      const content = this.form.controls.articleContent.value.trim();
      if (this.pdfFile) {
        await this.uploadLessonFile(
          courseId,
          sectionName,
          'ATTACHMENT',
          title,
          description,
          this.pdfFile,
          position,
          published,
          existing?.id,
        );
      } else if (existing && (existing.fileUrl || existing.type === 'pdf')) {
        await this.api.updateLesson(courseId, existing.id, {
          name: title,
          position,
          published,
          ...(content ? { content } : {}),
        });
      } else if (content) {
        if (existing) {
          await this.api.updateLesson(courseId, existing.id, {
            name: title,
            position,
            published,
            content,
          });
        } else {
          await this.api.createLinkLesson(courseId, {
            name: title,
            description,
            type: 'ATTACHMENT',
            sectionName,
            position,
            content,
            published,
          });
        }
      } else {
        this.formError.set('Write the article content or attach a PDF before saving.');
        return;
      }

      await this.finishRemote(courseId, `Saved "${title}".`);
    } catch (error) {
      this.formError.set(formatSaveError(error));
    } finally {
      this.saving.set(false);
    }
  }

  private positionOf(course: Course, lessonId: string): number {
    const ordered = course.sections.flatMap((section) =>
      section.lectures.flatMap((lecture) => lecture.items),
    );
    const index = ordered.findIndex((item) => item.id === lessonId);
    return index >= 0 ? index + 1 : nextLessonPosition(course);
  }

  /**
   * Upload flow: request a presigned PUT URL (`POST /api/v1/uploads`), upload the
   * file directly to S3/MinIO, then confirm through `POST /api/v1/uploads/confirm`
   * which creates the material and lesson.
   */
  private async uploadLessonFile(
    courseId: string,
    sectionName: string,
    apiType: 'TUTORIAL' | 'ATTACHMENT',
    title: string,
    description: string,
    file: File,
    position: number,
    published: boolean,
    replaceLessonId?: string,
  ): Promise<void> {
    const contentType =
      file.type || (apiType === 'ATTACHMENT' ? 'application/pdf' : 'video/mp4');
    // When replacing an existing uploaded material, create the new lesson at a
    // temporary position first so the unique (course_id, name, position)
    // constraint does not collide with the lesson we are about to delete.
    const replacing = !!replaceLessonId;
    const uploadPosition = replacing
      ? position + 100000 + Math.floor(Math.random() * 100000)
      : position;
    const intent = await this.api.createUploadIntent({
      fileName: file.name,
      contentType,
      sizeBytes: file.size,
      courseId,
      type: apiType,
      lessonName: title,
      lessonDescription: description || title,
      sectionName,
      position: uploadPosition,
    });
    const etag = await this.api.uploadFileToPresignedUrl(intent, file);
    const confirmed = await this.api.confirmUpload(intent.objectKey, file.size, etag ?? undefined);
    if (!confirmed.lessonId) {
      throw new Error('Upload succeeded but the lesson was not confirmed yet. Please try again.');
    }
    if (replaceLessonId && replaceLessonId !== confirmed.lessonId) {
      await this.api.deleteLesson(courseId, replaceLessonId);
    }
    const patch: { published?: boolean; position?: number } = {};
    if (!published) patch.published = false;
    if (replacing) patch.position = position;
    if (Object.keys(patch).length) {
      await this.api.updateLesson(courseId, confirmed.lessonId, patch);
    }
  }

  private async finishRemote(courseId: string, notice: string): Promise<void> {
    await this.portalService.loadCourse(courseId);
    this.notifyAndReturn(notice, courseId);
  }

  private notifyAndReturn(notice: string, courseIdOverride?: string): void {
    const courseId = courseIdOverride ?? this.courseId();
    const queryParams: Record<string, string> = { notice };
    if (this.folderParam) queryParams['folder'] = this.folderParam;
    void this.router.navigate(
      courseId ? this.studioUrl(courseId) : (this.isAdminStudio ? ['/admin', 'courses'] : ['/instructor-portal', 'courses']),
      { queryParams },
    );
  }
}
