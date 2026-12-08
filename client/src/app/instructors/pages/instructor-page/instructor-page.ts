import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CourseCard } from '../../../courses/components/course-card/course-card';
import {
  INSTRUCTORS,
  INSTRUCTOR_DETAILS,
  INSTRUCTOR_PAGE_COURSES,
} from '../../../data/mock-data';

@Component({
  imports: [CourseCard],
  selector: 'app-instructor-page',
  styleUrl: './instructor-page.css',
  templateUrl: './instructor-page.html',
})
export class InstructorPage {
  readonly username = inject(ActivatedRoute).snapshot.paramMap.get('username');

  readonly instructors = INSTRUCTORS;

  readonly instructor = this.instructors.find((item) => item.username === this.username) ?? {
    name:
      this.username
        ?.split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') ?? 'Instructor',
    image: INSTRUCTORS[0].image,
    bio: 'An experienced instructor committed to creating clear, engaging lessons and helping students achieve their goals.',
  };

  readonly courses = INSTRUCTOR_PAGE_COURSES;

  readonly instructorDetails = INSTRUCTOR_DETAILS;
}
