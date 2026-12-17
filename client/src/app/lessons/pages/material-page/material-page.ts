import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseApiService } from '../../../courses/api/course-api.service';
import { ApiCourseWithLessons, ApiLessonDetail, ApiWatchResponse } from '../../../courses/api/course-api.models';
import { StudentLearningService, ApiQuiz } from '../../../courses/api/student-learning.service';

@Component({
  selector: 'app-material-page',
  imports: [RouterLink],
  templateUrl: './material-page.html',
})
export class MaterialPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CourseApiService);
  private readonly learning = inject(StudentLearningService);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly locked = signal(false);
  readonly course = signal<ApiCourseWithLessons | null>(null);
  readonly lesson = signal<ApiLessonDetail | null>(null);
  readonly watch = signal<ApiWatchResponse | null>(null);
  readonly quiz = signal<ApiQuiz | null>(null);

  constructor() {
    const courseId = this.route.snapshot.paramMap.get('courseID') ?? '';
    const lessonId = this.route.snapshot.paramMap.get('lessonId') ?? '';
    if (!courseId || !lessonId) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }
    this.api.getPublicCourse(courseId).subscribe({
      next: (course) => {
        this.course.set(course);
        const lesson = course.lessons.find((entry) => entry.id === lessonId) ?? null;
        this.lesson.set(lesson);
        if (!lesson) {
          this.failed.set(true);
          this.loading.set(false);
          return;
        }
        this.learning.isEnrolled(courseId).subscribe({
          next: (enrolled) => {
            if (!enrolled) {
              this.locked.set(true);
              this.loading.set(false);
              return;
            }
            if (lesson.type === 'QUIZ') {
              this.learning.getQuiz(lessonId).subscribe({
                next: (quiz) => { this.quiz.set(quiz); this.loading.set(false); },
                error: () => { this.failed.set(true); this.loading.set(false); },
              });
              return;
            }
            this.api.getLessonWatchUrl(courseId, lessonId).subscribe({
              next: (watch) => { this.watch.set(watch); this.loading.set(false); },
              error: () => { this.failed.set(true); this.loading.set(false); },
            });
          },
          error: () => { this.failed.set(true); this.loading.set(false); },
        });
      },
      error: () => { this.failed.set(true); this.loading.set(false); },
    });
  }
}
