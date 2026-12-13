import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroBookOpenMicro,
  heroBookmarkMicro,
  heroDocumentTextMicro,
  heroInboxArrowDownMicro,
  heroPlayCircleMicro,
  heroQuestionMarkCircleMicro,
} from '@ng-icons/heroicons/micro';
import { TagModule } from 'primeng/tag';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { CourseService } from '../../../courses/services/course.service';
import type { LessonItem } from '../../../lessons/models/lesson.model';

@Component({
  selector: 'app-lecture-page',
  imports: [RouterLink, NgIcon, TagModule],
  viewProviders: [
    provideIcons({
      heroBookOpenMicro,
      heroBookmarkMicro,
      heroDocumentTextMicro,
      heroInboxArrowDownMicro,
      heroPlayCircleMicro,
      heroQuestionMarkCircleMicro,
    }),
  ],
  templateUrl: './lecture-page.html',
  styleUrl: './lecture-page.css',
})
export class LecturePage {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);

  iconForType(type: LessonItem['type']): string {
    switch (type) {
      case 'video':
        return 'heroPlayCircleMicro';
      case 'pdf':
        return 'heroDocumentTextMicro';
      case 'article':
        return 'heroBookOpenMicro';
      case 'quiz':
        return 'heroQuestionMarkCircleMicro';
      case 'homework':
        return 'heroInboxArrowDownMicro';
    }
  }

  readonly pageData = toSignal(
    this.route.paramMap.pipe(
      map((params) => {
        const course = this.courseService.getCourseById(params.get('courseID') ?? '');
        const lectureId = params.get('lec_id');

        const sourceLecture = course?.sections
          .flatMap((section) => section.lectures)
          .find((item) => item.id === lectureId);
        const lecture = sourceLecture
          ? {
              ...sourceLecture,
              items: sourceLecture.items.filter((item) => item.status !== 'Draft'),
            }
          : undefined;

        return { course, lecture };
      }),
    ),
    { initialValue: undefined },
  );

  readonly completedCount = computed(() => {
    const lecture = this.pageData()?.lecture;
    if (!lecture) return 0;

    return lecture.items.filter((item) => item.completed).length;
  });

  readonly progress = computed(() => {
    const total = this.pageData()?.lecture?.items.length ?? 0;
    if (!total) return 0;

    return Math.round((this.completedCount() / total) * 100);
  });
}
