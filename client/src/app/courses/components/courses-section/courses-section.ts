import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourseApiService } from '../../api/course-api.service';
import { GRADES, GradeInfo, listAllPublicCourses } from '../../catalog';

interface GradeTile extends GradeInfo {
  count: number;
}

/** Landing page block: only the grades that currently have courses. */
@Component({
  imports: [RouterLink],
  selector: 'app-courses-section',
  styleUrl: './courses-section.css',
  templateUrl: './courses-section.html',
})
export class CoursesSection {
  private readonly courseApi = inject(CourseApiService);
  readonly grades = signal<GradeTile[]>([]);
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
        this.grades.set(
          GRADES.map((grade) => ({
            ...grade,
            count: courses.filter((course) => course.grade === grade.id).length,
          })).filter((grade) => grade.count > 0),
        );
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }
}
