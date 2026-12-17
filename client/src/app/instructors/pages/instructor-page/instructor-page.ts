import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { findGrade } from '../../../courses/catalog';
import { CourseCard } from '../../../courses/components/course-card/course-card';
import {
  InstructorDetailGroup,
  InstructorProfileView,
  toInstructorSubject,
} from '../../models/instructor.model';
import { InstructorHero } from '../../components/instructor-hero/instructor-hero';
import { ApiTeacherPublicProfile, TeacherApiService } from '../../teacher-api.service';

interface InstructorCourseCardView {
  id: string;
  image: string;
  title: string;
  description: string;
  subject: string;
  price: number;
  instructor: string;
  year: string;
}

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

function formatLabel(raw: string | null | undefined): string {
  if (!raw?.trim()) return '';
  const key = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (KNOWN_SUBJECTS[key]) return KNOWN_SUBJECTS[key];
  return raw.trim().replace(/_/g, ' ');
}

@Component({
  imports: [CourseCard, InstructorHero, RouterLink],
  selector: 'app-instructor-page',
  styleUrl: './instructor-page.css',
  templateUrl: './instructor-page.html',
})
export class InstructorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly teacherApi = inject(TeacherApiService);
  private readonly title = inject(Title);

  readonly status = signal<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  readonly profile = signal<ApiTeacherPublicProfile | null>(null);
  private currentTeacherId: number | null = null;

  readonly instructor = computed<InstructorProfileView | null>(() => {
    const data = this.profile();
    if (!data) return null;
    const name = `${data.firstName} ${data.lastName}`.trim() || 'معلم';
    return {
      id: data.id,
      username: String(data.id),
      name,
      image: data.profileImageUrl ?? '',
      bio: data.bio?.trim() ?? '',
      specialization: formatLabel(data.specialization ?? data.subject) || 'معلم',
      subject: toInstructorSubject(data.subject ?? data.specialization),
    };
  });

  readonly subjectLabel = computed(() => {
    const data = this.profile();
    return formatLabel(data?.subject ?? data?.specialization) || 'عام';
  });

  readonly instructorDetails = computed<InstructorDetailGroup[]>(() => {
    const data = this.profile();
    if (!data) return [];
    const groups: InstructorDetailGroup[] = [];
    if (data.specialization) {
      groups.push({ title: 'التخصص', badges: [formatLabel(data.specialization)] });
    }
    for (const group of data.teachingDetails ?? []) {
      if (group.badges?.length) {
        groups.push({ title: group.title, badges: group.badges });
      }
    }
    return groups;
  });

  readonly courses = computed<InstructorCourseCardView[]>(() => {
    const data = this.profile();
    if (!data) return [];
    const teacherName = `${data.firstName} ${data.lastName}`.trim() || 'معلم';
    const fallbackSubject = formatLabel(data.subject);
    return (data.courses ?? []).map((course) => ({
      id: course.id,
      image: course.coverImage ?? '',
      title: course.name,
      description: course.description ?? '',
      subject: course.subject?.trim() || fallbackSubject,
      price: course.price,
      instructor: teacherName,
      year: findGrade(course.grade)?.label ?? course.grade,
    }));
  });

  readonly gradesTaught = computed(() => [...new Set(this.courses().map((c) => c.year))]);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const raw = params.get('username') ?? '';
      const numericId = /^\d+$/.test(raw) ? Number(raw) : NaN;
      if (!Number.isInteger(numericId) || numericId <= 0) {
        this.currentTeacherId = null;
        this.profile.set(null);
        this.status.set('not-found');
        return;
      }
      this.currentTeacherId = numericId;
      this.loadTeacher(numericId);
    });
  }

  retry(): void {
    if (this.currentTeacherId !== null) {
      this.loadTeacher(this.currentTeacherId);
    }
  }

  private loadTeacher(id: number): void {
    this.status.set('loading');
    this.teacherApi.getPublicTeacher(id).subscribe({
      next: (data) => {
        this.profile.set(data);
        this.status.set('ready');
        const fullName = `${data.firstName} ${data.lastName}`.trim();
        if (fullName) {
          this.title.setTitle(`${fullName} · corex64`);
        }
      },
      error: (err: unknown) => {
        this.profile.set(null);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.status.set('not-found');
        } else {
          this.status.set('error');
        }
      },
    });
  }
}
