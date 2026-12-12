import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroArrowLeftMicro } from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { CourseService } from '../../../courses/services/course.service';
import { LessonNav } from '../../components/lesson-nav/lesson-nav';

@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, NgIcon, LessonNav],
  viewProviders: [provideIcons({ heroArrowLeftMicro })],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.css',
})
export class LessonPage {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly pageData = toSignal(
    this.route.paramMap.pipe(
      map((params) => {
        const course = this.courseService.getCourseById(params.get('courseID') ?? '');
        const lecture = course?.sections
          .flatMap((section) => section.lectures)
          .find((item) => item.id === params.get('lec_id'));
        const lesson = lecture?.items.find(
          (item) => item.id === params.get('lesson_id') && item.status !== 'Draft',
        );

        return { course, lecture, lesson };
      }),
    ),
    { initialValue: undefined },
  );

  readonly videoUrl = computed(() => {
    const videoId = this.pageData()?.lesson?.videoId;

    return videoId
      ? this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://www.youtube.com/embed/${videoId}?rel=0`,
        )
      : null;
  });
}
