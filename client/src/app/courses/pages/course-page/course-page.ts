import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroBookmarkMicro } from '@ng-icons/heroicons/micro';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../auth/services/auth.service';
import { StudentApiService } from '../../../profile/services/student-api.service';
import { AccessCodeDialog } from '../../components/access-code-dialog/access-code-dialog';
import { CourseSection } from '../../components/course-section/course-section';
import { courseLessons } from '../../services/course-lessons';
import { CourseService } from '../../services/course.service';
import { CourseApiService } from '../../services/course-api.service';
import { adaptApiCourse } from '../../services/course-api.adapter';

@Component({
  imports: [NgIcon, RouterLink, CourseSection, AccessCodeDialog],
  viewProviders: [provideIcons({ heroBookmarkMicro })],
  selector: 'app-course-page',
  styleUrl: './course-page.css',
  templateUrl: './course-page.html',
})
export class CoursePage {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);
  private readonly auth = inject(AuthService);
  private readonly studentApi = inject(StudentApiService);
  private readonly courseApi = inject(CourseApiService);

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  readonly showCodeDialog = signal(false);
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  private unlockHandled = false;

  readonly course = computed(() =>
    this.courseService.getCourseById(this.params().get('courseID') ?? ''),
  );

  readonly progress = computed(() => {
    const course = this.course();
    if (!course) return { completed: 0, total: 0, percent: 0 };

    const lessons = courseLessons(course);
    const total = lessons.length;
    const completed = lessons.filter((lesson) => lesson.completed).length;
    const percent = total ? Math.round((completed / total) * 100) : 0;

    return { completed, total, percent };
  });

  private lastSyncedCourseId = '';
  private lastLoadedCourseId = '';

  constructor() {
    effect(() => {
      const courseId = this.params().get('courseID') ?? '';
      if (courseId && courseId !== this.lastLoadedCourseId) {
        this.lastLoadedCourseId = courseId;
        void this.loadPublicCourse(courseId);
      }
    });

    effect(() => {
      const course = this.course();
      if (!course || !this.auth.isStudent()) return;
      if (this.lastSyncedCourseId === course.id) return;
      this.lastSyncedCourseId = course.id;
      void this.syncEnrollment(course.id);
    });

    effect(() => {
      const course = this.course();
      const unlock = this.queryParams().get('unlock') === '1';
      if (!course || !unlock || this.unlockHandled) return;
      this.unlockHandled = true;
      if (this.auth.isStudent() && course.price && !course.isPurchased) {
        this.showCodeDialog.set(true);
      }
    });
  }

  private async loadPublicCourse(courseId: string): Promise<void> {
    try {
      const detail = await this.courseApi.getPublicCourse(courseId);
      const existing = this.courseService.getCourseById(courseId);
      const adapted = adaptApiCourse(detail.course, detail.lessons ?? []);
      if (existing?.isPurchased) adapted.isPurchased = true;
      this.courseService.upsertApiCourse(adapted);
    } catch {
      // Keep whatever the local store already has for this course.
    }
  }

  private async syncEnrollment(courseId: string): Promise<void> {
    try {
      const enrollments = await this.studentApi.listEnrollments();
      if (!enrollments.some((entry) => entry.courseId === courseId)) return;
      this.courseService.purchaseCourse(courseId);
      const progress = await this.studentApi.getCourseProgress(courseId);
      this.courseService.applyCourseProgress(courseId, progress.completedLessonIds, true);
    } catch {
      // Guests/offline sessions keep the local store state.
    }
  }

  onAction(): void {
    const course = this.course();
    if (!course) return;

    if (course.price) {
      this.showCodeDialog.set(true);
      return;
    }

    this.courseService.purchaseCourse(course.id);
  }

  onCodeUnlocked(): void {
    const course = this.course();
    this.showCodeDialog.set(false);
    if (!course) return;

    this.courseService.purchaseCourse(course.id);
    void this.syncEnrollment(course.id);
  }
}
