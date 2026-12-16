import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowLeftMicro,
  heroArrowRightMicro,
  heroArrowUpTrayMicro,
  heroCheckCircleMicro,
  heroDocumentTextMicro,
} from '@ng-icons/heroicons/micro';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../auth/services/auth.service';
import { findCourseLesson, studentSections } from '../../../courses/services/course-lessons';
import { adaptApiCourse } from '../../../courses/services/course-api.adapter';
import { CourseApiService } from '../../../courses/services/course-api.service';
import { CourseService } from '../../../courses/services/course.service';
import { StudentApiService } from '../../../profile/services/student-api.service';
import { QuizService } from '../../../quiz/services/quiz.service';
import { QuizSessionService } from '../../../quiz/services/quiz-session.service';
import { LessonNav } from '../../components/lesson-nav/lesson-nav';
import { HomeworkService } from '../../services/homework.service';
import { LessonItem } from '../../models/lesson.model';

const MAX_HOMEWORK_BYTES = 10 * 1024 * 1024;


@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, NgIcon, NgTemplateOutlet, LessonNav],
  viewProviders: [
    provideIcons({
      heroArrowLeftMicro,
      heroArrowRightMicro,
      heroArrowUpTrayMicro,
      heroCheckCircleMicro,
      heroDocumentTextMicro,
    }),
  ],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.css',
})
export class LessonPage {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);
  private readonly courseApi = inject(CourseApiService);
  private readonly studentApi = inject(StudentApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly quizService = inject(QuizService);
  private readonly quizSession = inject(QuizSessionService);
  private readonly auth = inject(AuthService);
  private readonly homework = inject(HomeworkService);

  private lastSyncedLessonId = '';
  private lastCourseRequested = '';
  readonly watchUrl = signal<string | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly quizSubmitted = this.quizSession.submitted;
  readonly quizResult = this.quizSession.result;
  readonly quizScore = computed(() => {
    const result = this.quizResult();
    return result
      ? `${result.score} / ${result.totalQuestions}`
      : `${this.quizService.correctCount()} / ${this.quizService.questions().length}`;
  });

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  readonly courseId = computed(() => this.params().get('courseID') ?? '');

  readonly pageData = computed(() => {
    const params = this.params();
    const course = this.courseService.getCourseById(params.get('courseID') ?? '');
    const located = findCourseLesson(course, params.get('lesson_id'));

    return {
      course,
      section: located?.section,
      lecture: located?.lecture,
      lesson: located?.lesson,
    };
  });

  readonly navSections = computed(() => {
    const course = this.pageData()?.course;
    return course ? studentSections(course) : [];
  });

  readonly lessonDescription = computed(() => {
    const data = this.pageData();
    return data?.lesson?.description || data?.lecture?.description || '';
  });

  readonly fileUrl = computed(
    () => this.watchUrl() || this.pageData()?.lesson?.fileUrl || '',
  );
  readonly fileSize = computed(() => this.pageData()?.lesson?.fileSize ?? '');
  readonly videoSrc = computed(
    () => this.watchUrl() || this.pageData()?.lesson?.videoUrl || '',
  );

  constructor() {
    effect(() => {
      const params = this.params();
      const courseId = params.get('courseID');
      const lessonId = params.get('lesson_id');
      if (!courseId || !lessonId) return;

      const course = this.courseService.getCourseById(courseId);
      if (findCourseLesson(course, lessonId)) {
        this.loading.set(false);
        this.loadError.set(null);
        return;
      }
      if (this.lastCourseRequested === courseId) return;
      this.lastCourseRequested = courseId;
      void this.loadCourse(courseId, lessonId);
    });

    effect(() => {
      const data = this.pageData();
      const user = this.auth.user();
      if (!data?.course || !data.lesson || user?.role !== 'STUDENT') return;
      if (this.lastSyncedLessonId === data.lesson.id) return;
      this.lastSyncedLessonId = data.lesson.id;
      this.watchUrl.set(null);
      void this.syncStudentLesson(data.course.id, data.lesson);
    });
  }

  private async loadCourse(courseId: string, lessonId: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const detail = await this.courseApi.getCourse(courseId);
      const adapted = adaptApiCourse(detail, detail.lessons ?? []);
      this.courseService.upsertApiCourse(adapted);
      if (!findCourseLesson(adapted, lessonId)) {
        this.loadError.set('This lesson could not be found in the course.');
      }
    } catch {
      this.loadError.set(
        'Could not load this lesson. Make sure you are enrolled in the course and try again.',
      );
      this.lastCourseRequested = '';
    } finally {
      this.loading.set(false);
    }
  }

  private async syncStudentLesson(courseId: string, lesson: LessonItem): Promise<void> {
    try {
      const progress = await this.studentApi.getCourseProgress(courseId);
      this.courseService.applyCourseProgress(courseId, progress.completedLessonIds, true);
    } catch {
      // Progress sync is best-effort when offline or not yet enrolled.
    }

    if (lesson.type === 'video' || lesson.type === 'pdf' || lesson.uploaded) {
      try {
        const watch = await this.courseApi.watchLesson(courseId, lesson.id);
        if (watch.url) this.watchUrl.set(watch.url);
      } catch {
        // External/YouTube lessons do not need a presigned URL.
      }
    }

    if (lesson.type === 'quiz') {
      const result = await this.quizSession.restoreResult(lesson.id);
      if (result) {
        this.courseService.setLessonCompleted(courseId, lesson.id, true);
      }
    }

    if (lesson.type === 'homework') {
      await this.homework.loadMySubmission(lesson.id);
    }
  }

  readonly articleText = computed(() => {
    const data = this.pageData();
    const lesson = data?.lesson;

    return lesson?.articleContent || this.lessonDescription();
  });

  readonly studentName = computed(() => {
    const user = this.auth.user();

    return user ? `${user.firstName} ${user.lastName}`.trim() : 'Guest Student';
  });

  readonly studentYear = computed(() => this.auth.user()?.year ?? 'Student');

  readonly homeworkSubmission = computed(() => {
    const lesson = this.pageData()?.lesson;
    if (!lesson) return undefined;

    return this.homework.findForStudent(lesson.id, this.studentName());
  });

  readonly uploadError = signal<string | null>(null);

  async toggleCompleted(): Promise<void> {
    const data = this.pageData();
    if (!data?.course || !data.lesson) return;

    const next = !data.lesson.completed;
    this.courseService.setLessonCompleted(data.course.id, data.lesson.id, next);
    if (!next) return;

    try {
      await this.studentApi.completeLesson(data.lesson.id);
    } catch {
      this.courseService.setLessonCompleted(data.course.id, data.lesson.id, false);
    }
  }

  readonly videoUrl = computed(() => {
    const videoId = this.pageData()?.lesson?.videoId;

    return videoId
      ? this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://www.youtube.com/embed/${videoId}?rel=0`,
        )
      : null;
  });

  onHomeworkFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.uploadHomework(file);
    input.value = '';
  }

  onHomeworkDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onHomeworkDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.uploadHomework(file);
  }

  readonly uploadingHomework = signal(false);

  async removeHomeworkSubmission(): Promise<void> {
    const lesson = this.pageData()?.lesson;
    if (!lesson) return;
    this.uploadError.set(null);
    const removed = await this.homework.removeRemote(lesson.id);
    if (!removed) {
      this.uploadError.set('Could not remove your homework submission. Please try again.');
    }
  }

  async uploadHomework(file: File): Promise<void> {
    const data = this.pageData();
    const { course, section, lecture, lesson } = data ?? {};
    if (!course || !section || !lesson || this.uploadingHomework()) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.uploadError.set('Submit your homework as a PDF file.');
      return;
    }
    if (file.size > MAX_HOMEWORK_BYTES) {
      this.uploadError.set('PDFs must be 10 MB or smaller.');
      return;
    }

    this.uploadError.set(null);
    this.uploadingHomework.set(true);
    try {
      await this.homework.uploadRemote({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        lectureTitle: section.title || lecture?.title || '',
        courseId: course.id,
        courseTitle: course.title,
        studentName: this.studentName(),
        studentYear: this.studentYear(),
        maxScore: lesson.maxScore ?? 20,
        file,
      });
    } catch {
      this.uploadError.set('Could not upload your homework. Please try again.');
    } finally {
      this.uploadingHomework.set(false);
    }
  }
}
