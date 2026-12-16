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

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  readonly showCodeDialog = signal(false);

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

  constructor() {
    effect(() => {
      const course = this.course();
      if (!course || !this.auth.isStudent()) return;
      if (this.lastSyncedCourseId === course.id) return;
      this.lastSyncedCourseId = course.id;
      void this.syncEnrollment(course.id);
    });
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
