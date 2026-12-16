import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CourseCard } from '../course-card/course-card';
import { Course } from '../../models/course.model';
import { adaptApiCourse } from '../../services/course-api.adapter';
import { CourseApiService } from '../../services/course-api.service';
import { CourseService } from '../../services/course.service';

@Component({
  imports: [CourseCard],
  selector: 'app-courses-section',
  styleUrl: './courses-section.css',
  templateUrl: './courses-section.html',
})
export class CoursesSection implements OnInit {
  private readonly courseService = inject(CourseService);
  private readonly courseApi = inject(CourseApiService);

  private readonly remoteCourses = signal<Course[] | null>(null);
  readonly courses = computed(
    () => this.remoteCourses() ?? this.courseService.publishedCourses(),
  );

  ngOnInit(): void {
    void this.loadCourses();
  }

  private async loadCourses(): Promise<void> {
    try {
      const courses = await this.courseApi.listPublicCourses();
      this.remoteCourses.set(
        courses.map((course) => adaptApiCourse(course, [])),
      );
    } catch {
      // Keep the current course list when the public endpoint is unavailable.
    }
  }
}
