import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { StudentLearningService } from '../../../courses/api/student-learning.service';
import { findGrade } from '../../../courses/catalog';
import { ApiHomeworkSubmission } from '../../../lessons/services/homework.service';
import { PROFILE_TABS } from '../../../shared/config/app-ui.config';
import { GradesPanel } from '../../components/grades-panel/grades-panel';
import { HomeworksPanel } from '../../components/homeworks-panel/homeworks-panel';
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
  StudentAnalyticsSummary,
  StudentHomeworkRow,
} from '../../models/profile.model';
import {
  ApiDashboardCourseSummary,
  ApiStudentDashboard,
  ApiStudentProfile,
  ApiStudentQuizResult,
  StudentProfileService,
} from '../../services/student-profile.service';

@Component({
  imports: [
    ProfileHeader,
    ProfileSidebar,
    ProgressPanel,
    HomeworksPanel,
    GradesPanel,
    PersonalPanel,
  ],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(StudentProfileService);
  private readonly learning = inject(StudentLearningService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private activeRequest: Subscription | null = null;

  readonly user = this.auth.user;
  readonly isLoggedIn = this.auth.isLoggedIn;

  readonly activeTab = signal<ProfileTab>('progress');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  private readonly studentProfile = signal<ApiStudentProfile | null>(null);
  private readonly dashboard = signal<ApiStudentDashboard | null>(null);
  private readonly quizResults = signal<ApiStudentQuizResult[]>([]);
  private readonly rawHomeworks = signal<ApiHomeworkSubmission[]>([]);

  readonly tabs = PROFILE_TABS;

  readonly displayName = computed(() => {
    const profile = this.studentProfile();
    if (profile) return `${profile.firstName} ${profile.lastName}`.trim();
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}`.trim() : 'طالب';
  });

  readonly initials = computed(() => {
    const profile = this.studentProfile();
    const first = profile?.firstName ?? this.user()?.firstName ?? '';
    const last = profile?.lastName ?? this.user()?.lastName ?? '';
    const value = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
    return value || 'ط';
  });

  readonly year = computed(() => {
    const profile = this.studentProfile();
    if (profile?.year) return findGrade(profile.year)?.label ?? profile.year;
    return this.user()?.year || 'غير محدد';
  });

  readonly phone = computed(() => this.studentProfile()?.phone ?? this.user()?.phone ?? 'غير محدد');

  readonly personalFields = computed<ProfileField[]>(() => {
    const profile = this.studentProfile();
    const user = this.user();
    const roleLabel =
      user?.role === 'TEACHER'
        ? 'معلم'
        : user?.role === 'ADMIN'
          ? 'مسؤول'
          : 'طالب';

    return [
      { label: 'الاسم الكامل', value: this.displayName() },
      { label: 'رقم الهاتف', value: profile?.phone ?? user?.phone ?? 'غير محدد' },
      { label: 'الصف الدراسي', value: this.year() },
      { label: 'الدور', value: roleLabel },
    ];
  });

  readonly homeworkRows = computed<StudentHomeworkRow[]>(() =>
    this.rawHomeworks().map((row) => ({
      id: row.id,
      courseId: row.courseId,
      courseName: row.courseName,
      sectionName: row.sectionName,
      lessonId: row.lessonId,
      lessonName: row.lessonName,
      fileName: row.fileName,
      sizeLabel: this.formatBytes(row.sizeBytes),
      downloadUrl: row.downloadUrl,
      status: row.status,
      score: row.score,
      maxScore: row.maxScore,
      percent:
        row.status === 'GRADED' && row.score !== null && row.maxScore > 0
          ? Math.round((row.score / row.maxScore) * 100)
          : null,
      feedback: row.feedback ?? '',
      submittedDate: this.formatDate(row.submittedAt),
      gradedDate: this.formatDate(row.gradedAt),
    })),
  );

  readonly courseProgress = computed<CourseProgress[]>(() => {
    const hwByCourse = new Map<string, { total: number; graded: number; pending: number }>();
    for (const hw of this.homeworkRows()) {
      const entry = hwByCourse.get(hw.courseId) ?? { total: 0, graded: 0, pending: 0 };
      entry.total += 1;
      if (hw.status === 'GRADED') entry.graded += 1;
      else entry.pending += 1;
      hwByCourse.set(hw.courseId, entry);
    }

    return (this.dashboard()?.courses ?? []).map((entry) => {
      const hw = hwByCourse.get(entry.courseId) ?? { total: 0, graded: 0, pending: 0 };
      return this.toCourseProgress(entry, hw);
    });
  });

  readonly overallProgress = computed(() =>
    Math.round(this.dashboard()?.overallProgress ?? 0),
  );

  readonly gradeRows = computed<GradeRow[]>(() =>
    this.quizResults().map((row) => ({
      id: String(row.id),
      courseId: row.courseId,
      course: row.courseName,
      lessonId: row.lessonId,
      assessment: row.lessonName,
      score: row.score,
      max: row.totalQuestions,
      percent: Math.round(row.percentage),
      date: this.formatDate(row.submittedAt),
    })),
  );

  readonly averageGrade = computed<number | null>(() => {
    const rows = this.gradeRows();
    if (!rows.length) return null;
    const total = rows.reduce((sum, row) => sum + row.percent, 0);
    return Math.round(total / rows.length);
  });

  readonly analytics = computed<StudentAnalyticsSummary>(() => {
    const courses = this.courseProgress();
    const homeworks = this.homeworkRows();
    const totalCompletedLessons = courses.reduce((sum, c) => sum + c.completedLessons, 0);
    const totalLessons = courses.reduce((sum, c) => sum + c.totalLessons, 0);
    const completedCourses = courses.filter((c) => c.status === 'Completed').length;

    const gradedHw = homeworks.filter((h) => h.percent !== null);
    const averageHomeworkPercent = gradedHw.length
      ? Math.round(gradedHw.reduce((sum, h) => sum + (h.percent ?? 0), 0) / gradedHw.length)
      : null;

    const incompleteCourses = courses
      .filter((c) => c.status !== 'Completed')
      .sort((a, b) => a.percent - b.percent);
    const focusNextCourse = incompleteCourses[0] ?? null;

    const rankedStrongest = [...courses].sort((a, b) => {
      const scoreDiff = (b.averageGrade ?? -1) - (a.averageGrade ?? -1);
      if (scoreDiff !== 0) return scoreDiff;
      return b.percent - a.percent;
    });
    const strongestCourse = rankedStrongest[0] ?? null;

    return {
      totalCompletedLessons,
      totalLessons,
      completedCourses,
      totalQuizzesTaken: this.gradeRows().length,
      averageQuizPercent: this.averageGrade(),
      totalHomeworksSubmitted: homeworks.length,
      gradedHomeworks: gradedHw.length,
      pendingHomeworks: homeworks.length - gradedHw.length,
      averageHomeworkPercent,
      strongestCourse,
      focusNextCourse,
    };
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.activeRequest?.unsubscribe());

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const tab = params.get('tab');
      if (tab === 'progress' || tab === 'homeworks' || tab === 'grades' || tab === 'personal') {
        this.activeTab.set(tab);
      }
    });

    effect(() => {
      // Automatically reload whenever authenticated student or learning activity changes.
      const user = this.user();
      this.learning.activityVersion();
      if (user?.role === 'STUDENT') {
        this.loadData();
      } else {
        this.activeRequest?.unsubscribe();
        this.studentProfile.set(null);
        this.dashboard.set(null);
        this.quizResults.set([]);
        this.rawHomeworks.set([]);
        this.loading.set(false);
      }
    });
  }

  refresh(): void {
    this.loadData();
  }

  selectTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/');
  }

  private loadData(): void {
    this.activeRequest?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);

    this.activeRequest = this.profileService.loadOverview().subscribe({
      next: ({ profile, dashboard, quizResults, homeworkSubmissions }) => {
        this.studentProfile.set(profile);
        this.dashboard.set(dashboard);
        this.quizResults.set(quizResults);
        this.rawHomeworks.set(homeworkSubmissions);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('تعذر تحميل بيانات لوحة الطالب. يرجى المحاولة مرة أخرى.');
        this.loading.set(false);
      },
    });
  }

  private toCourseProgress(
    entry: ApiDashboardCourseSummary,
    hw: { total: number; graded: number; pending: number },
  ): CourseProgress {
    const percent = Math.round(entry.progress ?? 0);
    const status: CourseStatus =
      entry.totalLessons > 0 && entry.completedLessons >= entry.totalLessons
        ? 'Completed'
        : entry.completedLessons > 0
          ? 'In progress'
          : 'Not started';

    return {
      courseId: entry.courseId,
      title: entry.courseName,
      image: entry.coverImage ?? '',
      completedLessons: entry.completedLessons,
      totalLessons: entry.totalLessons,
      percent,
      completedQuizzes: entry.completedQuizzes,
      averageGrade: entry.averageGrade === null ? null : Math.round(entry.averageGrade),
      homeworkSubmittedCount: hw.total,
      homeworkGradedCount: hw.graded,
      homeworkPendingCount: hw.pending,
      status,
    };
  }

  private formatBytes(bytes: number | null | undefined): string {
    if (!bytes) return '';
    return bytes < 1024 * 1024
      ? `${Math.ceil(bytes / 1024)} كيلوبايت`
      : `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`;
  }

  private formatDate(iso: string | null | undefined): string {
    if (!iso) return '';
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString('ar-EG', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
}
