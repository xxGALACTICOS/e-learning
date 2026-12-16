import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { register } from 'swiper/element/bundle';
import { RouterLink } from '@angular/router';
import type { Instructor } from '../../models/instructor.model';
import { ApiPublicInstructor, ApiSubject } from '../../../courses/models/course-api.model';
import { CourseApiService } from '../../../courses/services/course-api.service';
import type { InstructorSubject } from '../../models/instructor.model';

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

register();

interface SwiperElement extends HTMLElement {
  swiper: {
    slideNext: () => void;
    slidePrev: () => void;
  };
}

@Component({
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  selector: 'app-instructor-section',
  templateUrl: './instructor-section.html',
})
export class InstructorSection implements OnInit {
  private readonly instructorSwiper = viewChild<ElementRef<SwiperElement>>('instructorSwiper');
  private readonly courseApi = inject(CourseApiService);

  readonly instructors = signal<Instructor[]>([]);

  ngOnInit(): void {
    void this.loadInstructors();
  }

  private async loadInstructors(): Promise<void> {
    try {
      const instructors = await this.courseApi.listPublicInstructors();
      if (instructors.length) this.instructors.set(instructors.map(mapInstructor));
    } catch {
      this.instructors.set([]);
    }
  }

  showPrevious(): void {
    this.instructorSwiper()?.nativeElement.swiper.slidePrev();
  }

  showNext(): void {
    this.instructorSwiper()?.nativeElement.swiper.slideNext();
  }
}
