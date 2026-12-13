import { Component, computed, inject, signal } from '@angular/core';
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
import { CourseService, CreateLessonItemInput } from '../../../courses/services/course.service';
import {
  ContentPublishStatus,
  LessonEditorType,
  LessonItem,
} from '../../../lessons/models/lesson.model';
import { QuizDurationControl } from '../../../quiz/components/quiz-duration-control/quiz-duration-control';
import { QuizWorkspace } from '../../../quiz/components/quiz-workspace/quiz-workspace';
import { QuizService } from '../../../quiz/services/quiz.service';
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
export class LessonItemEditorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly quizService = inject(QuizService);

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
    const items: PortalBreadcrumb[] = [{ label: 'Courses', link: '/instructor-portal/courses' }];
    if (courseId) {
      items.push({
        label: this.course()?.title ?? 'Course',
        link: `/instructor-portal/courses/${courseId}`,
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
    status: new FormControl<ContentPublishStatus>('Published', { nonNullable: true }),
  });
  readonly formError = signal<string | null>(null);

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const type = this.editorType();
    const item = this.existingItem();
    const lecture = this.lecture();
    const course = this.course();
    const meta = TYPE_META[type];

    if (type === 'quiz') {
      if (item?.quiz) {
        this.quizService.loadQuiz(item.quiz);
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
      status: item?.status ?? 'Published',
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
    this.form.controls.videoUrl.setValue(URL.createObjectURL(file));
    this.videoFileName.set(file.name);
    this.videoFileSize.set(formatBytes(file.size));
  }

  removeVideoFile(): void {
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
    this.form.controls.articleFileUrl.setValue(URL.createObjectURL(file));
    this.articleFileName.set(file.name);
    this.articleFileSize.set(formatBytes(file.size));
  }

  removeArticleFile(): void {
    this.form.controls.articleFileUrl.setValue('');
    this.articleFileName.set('');
    this.articleFileSize.set('');
  }

  save(): void {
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
        status: this.form.controls.status.value,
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
        status: this.form.controls.status.value,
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
        status: this.form.controls.status.value,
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
      status: this.form.controls.status.value,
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
    void this.router.navigate(
      courseId ? ['/instructor-portal', 'courses', courseId] : ['/instructor-portal', 'courses'],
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

  private notifyAndReturn(notice: string): void {
    const courseId = this.courseId();
    void this.router.navigate(
      courseId ? ['/instructor-portal', 'courses', courseId] : ['/instructor-portal', 'courses'],
      { queryParams: { notice } },
    );
  }
}
