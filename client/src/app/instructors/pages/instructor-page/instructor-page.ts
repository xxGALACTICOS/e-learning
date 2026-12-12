import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CourseCard } from '../../../courses/components/course-card/course-card';
import {
  INSTRUCTORS,
  INSTRUCTOR_DETAILS,
  INSTRUCTOR_PAGE_COURSES,
} from '../../../data/mock-data';
import { InstructorPortalService } from '../../../instructor-portal/services/instructor-portal.service';
import { InstructorHero } from '../../components/instructor-hero/instructor-hero';

@Component({
  imports: [CourseCard, InstructorHero],
  selector: 'app-instructor-page',
  styleUrl: './instructor-page.css',
  templateUrl: './instructor-page.html',
})
export class InstructorPage {
  readonly username = inject(ActivatedRoute).snapshot.paramMap.get('username');
  private readonly portalService = inject(InstructorPortalService);

  readonly instructors = INSTRUCTORS;

  readonly instructor = computed(() => {
    const editableInstructor = this.portalService.instructor();
    if (editableInstructor.username === this.username) return editableInstructor;

    return (
      this.instructors.find((item) => item.username === this.username) ?? {
        name:
          this.username
            ?.split('-')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ') ?? 'Instructor',
        image: INSTRUCTORS[0].image,
        bio: 'An experienced instructor committed to creating clear, engaging lessons and helping students achieve their goals.',
        username: this.username ?? 'instructor',
        subject: INSTRUCTORS[0].subject,
      }
    );
  });

  readonly courses = INSTRUCTOR_PAGE_COURSES;

  readonly instructorDetails = computed(() =>
    this.username === this.portalService.instructor().username
      ? this.portalService.instructorDetails()
      : INSTRUCTOR_DETAILS,
  );
}
