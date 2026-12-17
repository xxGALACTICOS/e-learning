import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  InstructorProfileView,
  InstructorSubject,
  toInstructorSubject,
} from '../../models/instructor.model';
import { TeacherApiService } from '../../teacher-api.service';

export interface TeacherCardView extends InstructorProfileView {
  id: number;
  subjectLabel: string;
  accentGradient: string;
  publishedCourseCount: number;
  initials: string;
}

const SUBJECT_META: Record<InstructorSubject, { label: string; gradient: string }> = {
  math: { label: 'الرياضيات', gradient: 'from-[#17294e] via-[#2b52a1] to-[#4378ea]' },
  science: { label: 'العلوم', gradient: 'from-[#0f3d3e] via-[#1b6b68] to-[#2e9c92]' },
  english: { label: 'اللغة الإنجليزية', gradient: 'from-[#28205b] via-[#4a3a9c] to-[#7461d1]' },
  arabic: { label: 'اللغة العربية', gradient: 'from-[#16304d] via-[#275580] to-[#3f82b8]' },
  history: { label: 'الدراسات والتاريخ', gradient: 'from-[#3b264d] via-[#663e7d] to-[#8f5ba6]' },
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
  if (KNOWN_SUBJECTS[key]) return KNOWN_SUBJECTS[key];
  return raw.trim().replace(/_/g, ' ');
}

@Component({
  imports: [RouterLink],
  selector: 'app-instructor-section',
  templateUrl: './instructor-section.html',
})
export class InstructorSection {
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
            const meta = SUBJECT_META[subject];
            const initials =
              name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join('') || 'T';
            return {
              id: teacher.id,
              username: String(teacher.id),
              name,
              image: teacher.profileImageUrl ?? '',
              bio: teacher.bio?.trim() ?? '',
              specialization: teacher.specialization
                ? formatSubjectLabel(teacher.specialization, meta.label)
                : meta.label,
              subject,
              subjectLabel: formatSubjectLabel(teacher.subject, meta.label),
              accentGradient: meta.gradient,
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
}
