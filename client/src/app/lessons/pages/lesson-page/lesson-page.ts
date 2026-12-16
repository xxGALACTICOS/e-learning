import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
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
import { CourseService } from '../../../courses/services/course.service';
import { QuizService } from '../../../quiz/services/quiz.service';
import { QuizSessionService } from '../../../quiz/services/quiz-session.service';
import { LessonNav } from '../../components/lesson-nav/lesson-nav';
import { HomeworkService } from '../../services/homework.service';

const MAX_HOMEWORK_BYTES = 10 * 1024 * 1024;

function formatFileSize(bytes: number): string {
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
  private readonly sanitizer = inject(DomSanitizer);
  private readonly quizService = inject(QuizService);
  private readonly quizSession = inject(QuizSessionService);
  private readonly auth = inject(AuthService);
  private readonly homework = inject(HomeworkService);

  readonly quizSubmitted = this.quizSession.submitted;
  readonly quizScore = computed(
    () => `${this.quizService.correctCount()} / ${this.quizService.questions().length}`,
  );

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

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

  readonly fileUrl = computed(() => this.pageData()?.lesson?.fileUrl ?? '');
  readonly fileSize = computed(() => this.pageData()?.lesson?.fileSize ?? '');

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

  toggleCompleted(): void {
    const data = this.pageData();
    if (!data?.course || !data.lesson) return;

    this.courseService.setLessonCompleted(
      data.course.id,
      data.lesson.id,
      !data.lesson.completed,
    );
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

  removeHomeworkSubmission(): void {
    const submission = this.homeworkSubmission();
    if (submission) this.homework.remove(submission.id);
    this.uploadError.set(null);
  }

  uploadHomework(file: File): void {
    const data = this.pageData();
    const { course, section, lecture, lesson } = data ?? {};
    if (!course || !section || !lesson) return;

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
    this.homework.upload({
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      lectureTitle: section.title || lecture?.title || '',
      courseId: course.id,
      courseTitle: course.title,
      studentName: this.studentName(),
      studentYear: this.studentYear(),
      maxScore: lesson.maxScore ?? 20,
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      fileUrl: URL.createObjectURL(file),
    });
  }
}
