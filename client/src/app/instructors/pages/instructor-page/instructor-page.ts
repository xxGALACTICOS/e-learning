import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CourseCard } from '../../../courses/components/course-card/course-card';
import { ApiPublicInstructor, ApiSubject } from '../../../courses/models/course-api.model';
import { Course } from '../../../courses/models/course.model';
import { adaptApiCourse } from '../../../courses/services/course-api.adapter';
import { CourseApiService } from '../../../courses/services/course-api.service';
import { INSTRUCTOR_DETAILS } from '../../../shared/constants/catalog.constants';
import { InstructorPortalService } from '../../../instructor-portal/services/instructor-portal.service';
import {
  EMPTY_INSTRUCTOR,
  type Instructor,
  type InstructorSubject,
} from '../../models/instructor.model';
import { InstructorHero } from '../../components/instructor-hero/instructor-hero';

function subjectFromApi(subject?: ApiSubject | null): InstructorSubject {
  switch (subject) {
    case 'SCIENCE':
      return 'science';
    case 'ENGLISH':
      return 'english';
    case 'ARABIC':
      return 'arabic';
    case 'SOCIAL_STUDIES':
      return 'history';
    default:
      return 'math';
  }
}

function mapInstructor(item: ApiPublicInstructor): Instructor {
  return {
    username: item.username || String(item.id),
    name: item.name?.trim() || `${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() || 'Instructor',
    image: item.image?.trim() || '',
    bio: item.bio?.trim() || '',
    subject: subjectFromApi(item.subject),
  };
}

@Component({
  imports: [CourseCard, InstructorHero],
  selector: 'app-instructor-page',
  styleUrl: './instructor-page.css',
  templateUrl: './instructor-page.html',
})
export class InstructorPage implements OnInit {
  readonly username = inject(ActivatedRoute).snapshot.paramMap.get('username');
  private readonly portalService = inject(InstructorPortalService);
  private readonly courseApi = inject(CourseApiService);

  readonly remoteInstructor = signal<Instructor | null>(null);
  readonly remoteCourses = signal<Course[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  readonly instructor = computed<Instructor>(() => {
    const remote = this.remoteInstructor();
    if (remote) return remote;

    const editableInstructor = this.portalService.instructor();
    if (editableInstructor.username === this.username && editableInstructor.name) {
      return editableInstructor;
    }

    const displayName =
      this.username
        ?.split('-')
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') || 'Instructor';

    return {
      ...EMPTY_INSTRUCTOR,
      username: this.username ?? '',
      name: displayName,
    };
  });

  readonly courses = computed<Course[]>(() => this.remoteCourses());

  readonly instructorDetails = computed(() =>
    this.username === this.portalService.instructor().username
      ? this.portalService.instructorDetails()
      : INSTRUCTOR_DETAILS,
  );

  ngOnInit(): void {
    if (!this.username) return;
    void this.loadInstructor(this.username);
  }

  private async loadInstructor(username: string): Promise<void> {
    try {
      const detail = await this.courseApi.getPublicInstructor(username);
      if (detail.instructor) {
        this.remoteInstructor.set(mapInstructor(detail.instructor));
      }
      this.remoteCourses.set(
        (detail.courses ?? []).map((course) =>
          adaptApiCourse(course, []),
        ),
      );
    } catch {
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
