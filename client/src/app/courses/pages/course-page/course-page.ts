import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroBookmarkMicro } from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { CourseSection } from '../../components/course-section/course-section';
import { CourseService } from '../../services/course.service';

@Component({
  imports: [NgIcon, RouterLink, CourseSection],
  viewProviders: [provideIcons({ heroBookmarkMicro })],
  selector: 'app-course-page',
  styleUrl: './course-page.css',
  templateUrl: './course-page.html',
})
export class CoursePage {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);

  readonly course = toSignal(
    this.route.paramMap.pipe(
      map((params) =>
        this.courseService.getCourseById(params.get('courseID') ?? ''),
      ),
    ),
    { initialValue: undefined },
  );
}
