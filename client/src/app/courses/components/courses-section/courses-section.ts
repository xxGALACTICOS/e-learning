import { Component, inject } from '@angular/core';
import { CourseCard } from '../course-card/course-card';
import { CourseService } from '../../services/course.service';

@Component({
  imports: [CourseCard],
  selector: 'app-courses-section',
  styleUrl: './courses-section.css',
  templateUrl: './courses-section.html',
})
export class CoursesSection {
  private readonly courseService = inject(CourseService);

  readonly courses = this.courseService.publishedCourses;
}
