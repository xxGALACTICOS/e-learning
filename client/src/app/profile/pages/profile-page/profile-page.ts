import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { Course } from '../../../courses/models/course.model';
import { CourseService } from '../../../courses/services/course.service';
import { ApiCourseProgress, ApiEnrollment, ApiStudentDashboard, ApiStudentProfile } from '../../models/student-api.model';
import {
  ApiUpdateStudentProfilePayload,
  StudentApiService,
} from '../../services/student-api.service';
import { GRADE_TO_YEAR } from '../../../courses/services/course-api.adapter';
import { GradesPanel } from '../../components/grades-panel/grades-panel';
import {
  EditableProfile,
  PersonalPanel,
} from '../../components/personal-panel/personal-panel';
import { ProfileHeader } from '../../components/profile-header/profile-header';
import { ProfileSidebar } from '../../components/profile-sidebar/profile-sidebar';
import { ProgressPanel } from '../../components/progress-panel/progress-panel';
import { MyCoursesPanel } from '../../components/my-courses-panel/my-courses-panel';
import {
  CourseProgress,
  CourseStatus,
  GradeRow,
  ProfileField,
  ProfileTab,
} from '../../models/profile.model';
import { PROFILE_TABS } from '../../../shared/constants/catalog.constants';

@Component({
  imports: [ProfileHeader, ProfileSidebar, ProgressPanel, MyCoursesPanel, GradesPanel, PersonalPanel],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly studentApi = inject(StudentApiService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly isLoggedIn = this.auth.isLoggedIn;

  readonly activeTab = signal<ProfileTab>('progress');

  readonly tabs = PROFILE_TABS;

  readonly studentProfile = signal<ApiStudentProfile | null>(null);
  readonly dashboard = signal<ApiStudentDashboard | null>(null);
  readonly enrollments = signal<ApiEnrollment[] | null>(null);
  readonly progressByCourse = signal<Record<string, ApiCourseProgress>>({});
  readonly savedMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);

  constructor() {
    if (this.auth.user()?.role === 'STUDENT') {
      void this.loadStudentData();
    }
  }

  private async loadStudentData(): Promise<void> {
    const [profile, dashboard, enrollments] = await Promise.allSettled([
      this.studentApi.getProfile(),
      this.studentApi.getDashboard(),
      this.studentApi.listEnrollments(),
    ]);
    if (profile.status === 'fulfilled') this.studentProfile.set(profile.value);
    if (dashboard.status === 'fulfilled') this.dashboard.set(dashboard.value);
    if (enrollments.status === 'fulfilled') {
      this.enrollments.set(enrollments.value);
      for (const enrollment of enrollments.value) {
        this.courseService.purchaseCourse(enrollment.courseId);
      }
    }

    const courseIds = new Set<string>();
    if (enrollments.status === 'fulfilled') {
      enrollments.value.forEach((entry) => courseIds.add(entry.courseId));
    } else if (dashboard.status === 'fulfilled') {
      dashboard.value.courses.forEach((entry) => courseIds.add(entry.courseId));
    }

    const progressEntries = await Promise.all(
      [...courseIds].map(async (courseId) => {
        try {
          return [courseId, await this.studentApi.getCourseProgress(courseId)] as const;
        } catch {
          return null;
        }
      }),
    );
    const next: Record<string, ApiCourseProgress> = {};
    for (const entry of progressEntries) {
      if (!entry) continue;
      next[entry[0]] = entry[1];
      this.courseService.applyCourseProgress(entry[0], entry[1].completedLessonIds, true);
    }
    if (Object.keys(next).length) {
      this.progressByCourse.update((current) => ({ ...current, ...next }));
    }
  }

  readonly displayName = computed(() => {
    const profile = this.studentProfile();
    const user = this.user();

    if (profile) return `${profile.firstName} ${profile.lastName}`.trim();
    if (!user) return 'Guest Student';

    return `${user.firstName} ${user.lastName}`.trim();
  });

  readonly initials = computed(() => {
    const profile = this.studentProfile();
    const user = this.user();

    if (profile) {
      return `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();
    }
    if (!user) return 'GS';

    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  readonly year = computed(() => this.user()?.year ?? 'Not provided');
  readonly phone = computed(() => this.studentProfile()?.phone ?? this.user()?.phone ?? 'Not provided');

  readonly editableProfile = computed<EditableProfile | null>(() => {
    const profile = this.studentProfile();
    const user = this.user();
    const source = profile ?? user;
    if (!source) return null;
    return {
      firstName: source.firstName ?? '',
      lastName: source.lastName ?? '',
      phone: source.phone ?? '',
      year: this.year(),
    };
  });

  async savePersonalProfile(payload: ApiUpdateStudentProfilePayload): Promise<void> {
    this.savedMessage.set(null);
    this.saveError.set(null);
    try {
      const updated = await this.studentApi.updateProfile(payload);
      this.studentProfile.set(updated);
      this.auth.updateSession({
        firstName: updated.firstName,
        lastName: updated.lastName,
        phone: updated.phone,
        year: GRADE_TO_YEAR[updated.year] ?? this.year(),
      });
      this.savedMessage.set('Your personal information has been updated.');
    } catch (error) {
      const body =
        typeof error === 'object' && error !== null
          ? (error as { error?: unknown }).error
          : null;
      const message =
        typeof body === 'string'
          ? body
          : body && typeof body === 'object'
            ? String(
                (body as Record<string, unknown>)['message'] ??
                  (body as Record<string, unknown>)['detail'] ??
                  '',
              )
            : '';
      this.saveError.set(message.trim() || 'Could not update your profile. Please try again.');
    }
  }

  readonly personalFields = computed<ProfileField[]>(() => {
    const profile = this.studentProfile();
    const user = this.user();

    return [
      { label: 'First name', value: profile?.firstName ?? user?.firstName ?? 'Not provided' },
      { label: 'Last name', value: profile?.lastName ?? user?.lastName ?? 'Not provided' },
      { label: 'Phone number', value: profile?.phone ?? user?.phone ?? 'Not provided' },
      { label: 'Academic year', value: user?.year ?? 'Not provided' },
    ];
  });

  readonly courseProgress = computed<CourseProgress[]>(() => {
    const remoteEnrollments = this.enrollments();
    const dashboard = this.dashboard();
    const progressByCourse = this.progressByCourse();

    const entries: { courseId: string; title?: string; coverImage?: string | null; grade?: number }[] =
      remoteEnrollments?.length
        ? remoteEnrollments.map((entry) => ({
            courseId: entry.courseId,
            title: entry.courseName,
            coverImage: entry.coverImage,
            grade:
              dashboard?.courses.find((item) => item.courseId === entry.courseId)
                ?.averageGrade ?? 0,
          }))
        : dashboard?.courses.length
          ? dashboard.courses.map((entry) => ({
              courseId: entry.courseId,
              title: entry.courseName,
              coverImage: entry.coverImage,
              grade: entry.averageGrade ?? 0,
            }))
          : [];

    return entries.flatMap((entry) => {
      const course = this.remoteCourse(entry.courseId, entry.title, entry.coverImage) ??
        this.courseService.getCourseById(entry.courseId);
      if (!course) return [];

      const remoteProgress = progressByCourse[entry.courseId];
      const dashboardCourse = dashboard?.courses.find((item) => item.courseId === entry.courseId);
      const totalLessons = remoteProgress?.totalLessons || course.sections
        .flatMap((section) => section.lectures)
        .flatMap((lecture) => lecture.items).length;
      const completedLessons = remoteProgress?.completedLessons ?? dashboardCourse?.completedLessons ?? 0;
      const percent = remoteProgress
        ? Math.round(remoteProgress.percentage)
        : totalLessons
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0;
      const status: CourseStatus = percent >= 100 ? 'Completed' : 'In progress';

      return [
        {
          course,
          completedLessons,
          totalLessons,
          percent,
          grade: entry.grade ?? 0,
          status,
        },
      ];
    });
  });

  private remoteCourse(
    courseId: string,
    title?: string,
    coverImage?: string | null,
  ): Course | null {
    const existing = this.courseService.getCourseById(courseId);
    if (existing) return existing;
    if (!title) return null;
    return {
      id: courseId,
      title,
      description: '',
      image: coverImage ?? '',
      instructor: '',
      year: '',
      subject: '',
      status: 'Published',
      price: 0,
      enrolledStudents: 0,
      updatedAt: 'Just now',
      isPurchased: true,
      source: 'api',
      sections: [],
    };
  }

  readonly overallProgress = computed(() => {
    const courses = this.courseProgress();
    const dashboard = this.dashboard();
    if (dashboard?.overallProgress != null && this.progressByCourse()) {
      return Math.round(dashboard.overallProgress);
    }
    const completed = courses.reduce((total, item) => total + item.completedLessons, 0);
    const lessons = courses.reduce((total, item) => total + item.totalLessons, 0);

    return lessons ? Math.round((completed / lessons) * 100) : 0;
  });

  readonly gradeRows = computed<GradeRow[]>(() => {
    const dashboard = this.dashboard();
    if (!dashboard?.courses.length) return [];

    return dashboard.courses.flatMap((entry) => {
      if (entry.averageGrade == null) return [];
      const percent = Math.max(0, Math.min(100, Math.round(entry.averageGrade)));
      return [
        {
          id: `course-${entry.courseId}`,
          course: entry.courseName,
          assessment: 'Overall course average',
          score: percent,
          max: 100,
          percent,
          date: '',
        },
      ];
    });
  });

  readonly averageGrade = computed(() => {
    const rows = this.gradeRows();
    if (!rows.length) return 0;

    return Math.round(rows.reduce((total, row) => total + row.score, 0) / rows.length);
  });

  selectTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
