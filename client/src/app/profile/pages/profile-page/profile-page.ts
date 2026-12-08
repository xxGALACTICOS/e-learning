import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { CourseService } from '../../../courses/services/course.service';
import { GradesPanel } from '../../components/grades-panel/grades-panel';
import { PersonalPanel } from '../../components/personal-panel/personal-panel';
import { ProfileHeader } from '../../components/profile-header/profile-header';
import { ProfileSidebar } from '../../components/profile-sidebar/profile-sidebar';
import { ProgressPanel } from '../../components/progress-panel/progress-panel';
import {
  CourseProgress,
  CourseStatus,
  GradeRow,
  ProfileField,
  ProfileTab,
  ProfileTabItem,
} from '../../models/profile.model';

// Demo data until the progress and grading endpoints are available.
const ENROLLED_COURSES = [
  { id: '1', completedLessons: 17, grade: 88 },
  { id: '2', completedLessons: 9, grade: 76 },
  { id: '3', completedLessons: 24, grade: 94 },
];

const GRADE_ROWS = [
  {
    id: 'math-quiz',
    course: 'Mathematics',
    assessment: 'Algebra quiz',
    score: 18,
    max: 20,
    date: 'Nov 12, 2026',
  },
  {
    id: 'math-midterm',
    course: 'Mathematics',
    assessment: 'Midterm exam',
    score: 44,
    max: 50,
    date: 'Nov 28, 2026',
  },
  {
    id: 'physics-quiz',
    course: 'Physics',
    assessment: 'Motion quiz',
    score: 15,
    max: 20,
    date: 'Nov 18, 2026',
  },
  {
    id: 'physics-lab',
    course: 'Physics',
    assessment: 'Forces lab report',
    score: 8,
    max: 20,
    date: 'Dec 02, 2026',
  },
  {
    id: 'english-essay',
    course: 'English',
    assessment: 'Writing essay',
    score: 28,
    max: 30,
    date: 'Nov 22, 2026',
  },
  {
    id: 'english-final',
    course: 'English',
    assessment: 'Final exam',
    score: 46,
    max: 50,
    date: 'Dec 05, 2026',
  },
];

@Component({
  imports: [ProfileHeader, ProfileSidebar, ProgressPanel, GradesPanel, PersonalPanel],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly isLoggedIn = this.auth.isLoggedIn;

  readonly activeTab = signal<ProfileTab>('progress');

  readonly tabs: ProfileTabItem[] = [
    { id: 'progress', label: 'Progress', icon: 'heroChartBarMicro' },
    { id: 'grades', label: 'Gradings', icon: 'heroAcademicCapMicro' },
    { id: 'personal', label: 'Personal Information', icon: 'heroUserMicro' },
  ];

  readonly displayName = computed(() => {
    const user = this.user();

    if (!user) return 'Guest Student';

    return `${user.firstName} ${user.lastName}`.trim();
  });

  readonly initials = computed(() => {
    const user = this.user();

    if (!user) return 'GS';

    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  readonly year = computed(() => this.user()?.year ?? 'Not provided');
  readonly phone = computed(() => this.user()?.phone ?? 'Not provided');

  readonly personalFields = computed<ProfileField[]>(() => {
    const user = this.user();

    return [
      { label: 'First name', value: user?.firstName ?? 'Not provided' },
      { label: 'Last name', value: user?.lastName ?? 'Not provided' },
      { label: 'Phone number', value: user?.phone ?? 'Not provided' },
      { label: 'Academic year', value: user?.year ?? 'Not provided' },
    ];
  });

  readonly courseProgress: CourseProgress[] = ENROLLED_COURSES.flatMap((entry) => {
    const course = this.courseService.getCourseById(entry.id);

    if (!course) return [];

    const totalLessons = course.sections
      .flatMap((section) => section.lectures)
      .flatMap((lecture) => lecture.items).length;
    const percent = totalLessons ? Math.round((entry.completedLessons / totalLessons) * 100) : 0;
    const status: CourseStatus = percent === 100 ? 'Completed' : 'In progress';

    return [
      {
        course,
        completedLessons: entry.completedLessons,
        totalLessons,
        percent,
        grade: entry.grade,
        status,
      },
    ];
  });

  readonly overallProgress = computed(() => {
    const completed = this.courseProgress.reduce((total, item) => total + item.completedLessons, 0);
    const lessons = this.courseProgress.reduce((total, item) => total + item.totalLessons, 0);

    return lessons ? Math.round((completed / lessons) * 100) : 0;
  });

  readonly averageGrade = computed(() => {
    if (!this.courseProgress.length) return 0;

    return Math.round(
      this.courseProgress.reduce((total, item) => total + item.grade, 0) /
      this.courseProgress.length,
    );
  });

  readonly gradeRows: GradeRow[] = GRADE_ROWS.map((row) => ({
    ...row,
    percent: Math.round((row.score / row.max) * 100),
  }));

  selectTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
