import { Component, inject, signal } from '@angular/core';
import { ApiCourse } from '../../api/course-api.models';
import { CourseApiService } from '../../api/course-api.service';
import { findGrade, listAllPublicCourses } from '../../catalog';
import { CourseCard } from '../course-card/course-card';

@Component({
  imports: [CourseCard],
  selector: 'app-courses-section',
  styleUrl: './courses-section.css',
  templateUrl: './courses-section.html',
})
export class CoursesSection {
  private readonly courseApi = inject(CourseApiService);
  readonly courses = signal<ApiCourse[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    listAllPublicCourses(this.courseApi).subscribe({
      next: (courses) => {
        this.courses.set(courses);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  gradeLabel(code: string): string {
    return findGrade(code)?.label ?? code;
  }
}
