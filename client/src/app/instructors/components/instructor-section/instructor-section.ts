import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, inject, signal, viewChild } from '@angular/core';
import { register } from 'swiper/element/bundle';
import { RouterLink } from '@angular/router';
import { TeacherApiService } from '../../teacher-api.service';
import type { Instructor } from '../../../data/mock-data';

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
export class InstructorSection {
  private readonly teacherApi = inject(TeacherApiService);
  readonly instructors = signal<Instructor[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  constructor() {
    this.teacherApi.listPublicTeachers().subscribe({
      next: (teachers) => {
        this.instructors.set(teachers.map((teacher) => {
          const name = `${teacher.firstName} ${teacher.lastName}`.trim();
          const subject = this.toSubject(teacher.subject ?? teacher.specialization);
          return {
            id: teacher.id,
            username: `${teacher.firstName}-${teacher.lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            name,
            image: '',
            bio: teacher.bio ?? teacher.specialization ?? '',
            subject,
          };
        }));
        this.loading.set(false);
      },
      error: () => { this.loadError.set(true); this.loading.set(false); },
    });
  }

  private toSubject(value: string | null): Instructor['subject'] {
    const normalized = (value ?? '').toLowerCase();
    if (normalized.includes('arabic')) return 'arabic';
    if (normalized.includes('english')) return 'english';
    if (normalized.includes('science')) return 'science';
    if (normalized.includes('social') || normalized.includes('history')) return 'history';
    return 'math';
  }

  private readonly instructorSwiper = viewChild<ElementRef<SwiperElement>>('instructorSwiper');

  showPrevious(): void {
    this.instructorSwiper()?.nativeElement.swiper.slidePrev();
  }

  showNext(): void {
    this.instructorSwiper()?.nativeElement.swiper.slideNext();
  }
}
