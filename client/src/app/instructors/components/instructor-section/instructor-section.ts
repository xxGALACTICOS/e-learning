import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { register } from 'swiper/element/bundle';
import {
  InstructorProfileView,
  InstructorSubject,
  toInstructorSubject,
} from '../../models/instructor.model';
import { TeacherApiService } from '../../teacher-api.service';

export interface TeacherCardView extends InstructorProfileView {
  id: number;
  subjectLabel: string;
  publishedCourseCount: number;
  initials: string;
}

const SUBJECT_LABELS: Record<InstructorSubject, string> = {
  math: 'الرياضيات',
  science: 'العلوم',
  english: 'اللغة الإنجليزية',
  arabic: 'اللغة العربية',
  history: 'الدراسات والتاريخ',
};

const KNOWN_SUBJECTS: Record<string, string> = {
  MATH: 'الرياضيات',
  MATHEMATICS: 'الرياضيات',
  SCIENCE: 'العلوم',
  PHYSICS: 'الفيزياء',
  CHEMISTRY: 'الكيمياء',
  BIOLOGY: 'الأحياء',
  ENGLISH: 'اللغة الإنجليزية',
  ARABIC: 'اللغة العربية',
  HISTORY: 'التاريخ',
  GEOGRAPHY: 'الجغرافيا',
  SOCIAL_STUDIES: 'الدراسات الاجتماعية',
  FRENCH: 'اللغة الفرنسية',
  GERMAN: 'اللغة الألمانية',
  COMPUTER_SCIENCE: 'الحاسب الآلي',
};

function formatSubjectLabel(raw: string | null | undefined, fallback: string): string {
  if (!raw?.trim()) return fallback;
  const key = raw.trim().toUpperCase().replace(/\s+/g, '_');
  return KNOWN_SUBJECTS[key] ?? raw.trim().replace(/_/g, ' ');
}

register();

interface SwiperElement extends HTMLElement {
  swiper?: {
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
  private readonly instructorSwiper = viewChild<ElementRef<SwiperElement>>('instructorSwiper');
  private readonly teacherApi = inject(TeacherApiService);

  readonly instructors = signal<TeacherCardView[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.teacherApi.listPublicTeachers().subscribe({
      next: (teachers) => {
        this.instructors.set(
          teachers.map((teacher) => {
            const name = `${teacher.firstName} ${teacher.lastName}`.trim() || 'معلم';
            const subject = toInstructorSubject(teacher.subject ?? teacher.specialization);
            const fallbackLabel = SUBJECT_LABELS[subject];
            const initials =
              name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join('') || 'م';
            return {
              id: teacher.id,
              username: String(teacher.id),
              name,
              image: teacher.profileImageUrl?.trim() ?? '',
              bio: teacher.bio?.trim() ?? '',
              specialization: teacher.specialization
                ? formatSubjectLabel(teacher.specialization, fallbackLabel)
                : fallbackLabel,
              subject,
              subjectLabel: formatSubjectLabel(teacher.subject, fallbackLabel),
              publishedCourseCount: teacher.publishedCourseCount ?? 0,
              initials,
            };
          }),
        );
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  showPrevious(): void {
    this.instructorSwiper()?.nativeElement.swiper?.slidePrev();
  }

  showNext(): void {
    this.instructorSwiper()?.nativeElement.swiper?.slideNext();
  }
}
