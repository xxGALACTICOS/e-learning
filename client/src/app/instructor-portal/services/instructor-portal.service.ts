import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';
import {
  InstructorDetailGroup,
  InstructorProfileView,
  toInstructorSubject,
} from '../../instructors/models/instructor.model';
import {
  ApiTeacherProfile,
  TeacherApiService,
  UpdateTeacherProfileInput,
} from '../../instructors/teacher-api.service';
import { Course } from '../../courses/models/course.model';
import { InstructorCourseStore } from '../../courses/api/instructor-course.store';
import { findGrade } from '../../courses/catalog';
import { STUDIO_GRADES } from '../../shared/config/app-ui.config';
import { ApiHomeworkSubmission, HomeworkService } from '../../lessons/services/homework.service';
import {
  AssessmentStatus,
  CourseEngagementOverview,
  EngagementLevel,
  InstructorAssessment,
  StudentCourseProgress,
  StudentSubmission,
  StudioGrade,
} from '../models/instructor-portal.model';
import {
  ApiEngagementLevel,
  ApiInstructorStudentProgressRow,
  InstructorAnalyticsService,
  InstructorProgressQuery,
} from './instructor-analytics.service';

export interface GradeSummary extends StudioGrade {
  courseCount: number;
  publishedCount: number;
  draftCount: number;
  lectureCount: number;
  lessonCount: number;
  studentCount: number;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('ar-EG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatBytes(bytes: number | null | undefined): string | undefined {
  if (!bytes) return undefined;
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} ك.ب`
    : `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

function mapEngagement(level: ApiEngagementLevel): EngagementLevel {
  switch (level) {
    case 'HIGH':
      return 'High';
    case 'AT_RISK':
      return 'At Risk';
    default:
      return 'Moderate';
  }
}

@Injectable({
  providedIn: 'root',
})
export class InstructorPortalService {
  private readonly courseStore = inject(InstructorCourseStore);
  private readonly auth = inject(AuthService);
  private readonly homeworkService = inject(HomeworkService);
  private readonly analyticsService = inject(InstructorAnalyticsService);
  private readonly teacherApi = inject(TeacherApiService);

  private readonly profileState = signal<{
    id?: number;
    firstName: string;
    lastName: string;
    image: string;
    bio: string;
    specialization: string;
    subject: string | null;
  }>({
    firstName: '',
    lastName: '',
    image: '',
    bio: '',
    specialization: '',
    subject: null,
  });
  private readonly instructorDetailsState = signal<InstructorDetailGroup[]>([]);
  readonly profileLoading = signal(false);
  readonly profileError = signal<string | null>(null);
  private readonly extraGradesState = signal<StudioGrade[]>([]);

  // Real backend-loaded homework submissions state
  private readonly submissionsState = signal<StudentSubmission[]>([]);
  readonly submissionsLoading = signal(false);
  readonly submissionsError = signal<string | null>(null);

  // Real backend-loaded instructor progress dashboard state
  private readonly progressRowsState = signal<StudentCourseProgress[]>([]);
  private readonly courseSummariesState = signal<CourseEngagementOverview[]>([]);
  readonly progressTotalEnrollments = signal(0);
  readonly progressAverageCompletion = signal(0);
  readonly progressAverageQuizScore = signal<number | null>(null);
  readonly progressAtRiskCount = signal(0);
  readonly progressTotalFiltered = signal(0);
  readonly progressPage = signal(0);
  readonly progressTotalPages = signal(0);
  readonly progressLoading = signal(false);
  readonly progressError = signal<string | null>(null);

  /** Homework lessons surfaced from synced courses. */
  private readonly homeworkAssessments = computed<InstructorAssessment[]>(() =>
    this.courses().flatMap((course) =>
      course.sections.flatMap((section) =>
        section.lectures.flatMap((lecture) =>
          lecture.items
            .filter((item) => item.type === 'homework')
            .map((item) => ({
              id: item.id,
              courseId: course.id,
              courseTitle: course.title,
              title: item.title,
              type: 'Assignment' as const,
              dueDate: item.dueDate ?? '',
              durationMinutes: 0,
              maxScore: item.maxScore ?? 20,
              status: (item.status === 'Draft' ? 'Draft' : 'Published') as AssessmentStatus,
              questions: [],
              source: 'homework' as const,
            })),
        ),
      ),
    ),
  );

  readonly homeworkSubmissions = this.submissionsState.asReadonly();
  readonly pendingHomeworkCount = computed(
    () => this.submissionsState().filter((item) => item.status === 'Pending').length,
  );

  readonly instructor = computed<InstructorProfileView>(() => {
    const state = this.profileState();
    const user = this.auth.user();
    const first = state.firstName || user?.firstName || '';
    const last = state.lastName || user?.lastName || '';
    return {
      id: state.id,
      username: state.id ? String(state.id) : (user?.phone ?? ''),
      name: [first, last].filter(Boolean).join(' ') || 'معلم',
      image: state.image,
      bio: state.bio,
      specialization: state.specialization,
      subject: toInstructorSubject(state.subject ?? state.specialization),
    };
  });
  readonly instructorDetails = this.instructorDetailsState.asReadonly();
  readonly courses = this.courseStore.courses;
  readonly assessments = this.homeworkAssessments;
  readonly submissions = this.submissionsState.asReadonly();
  readonly studentProgress = this.progressRowsState.asReadonly();
  readonly courseSummaries = this.courseSummariesState.asReadonly();

  loadHomeworkSubmissions(courseId?: string): void {
    this.submissionsLoading.set(true);
    this.submissionsError.set(null);
    this.homeworkService.listInstructorSubmissions({ courseId }).subscribe({
      next: (rows) => {
        this.submissionsState.set(rows.map((row) => this.mapSubmission(row)));
        this.submissionsLoading.set(false);
      },
      error: () => {
        this.submissionsError.set('تعذر تحميل تسليمات الواجبات.');
        this.submissionsLoading.set(false);
      },
    });
  }

  gradeSubmission(
    submissionId: string,
    score: number,
    feedback: string,
    maxScore?: number,
  ): Observable<StudentSubmission> {
    return this.homeworkService
      .gradeSubmission(submissionId, { score, maxScore, feedback: feedback.trim() })
      .pipe(
        map((updated) => this.mapSubmission(updated)),
        tap((mapped) => {
          this.submissionsState.update((list) =>
            list.map((item) => (item.id === mapped.id ? mapped : item)),
          );
        }),
      );
  }

  loadStudentProgress(query: InstructorProgressQuery = {}): void {
    this.progressLoading.set(true);
    this.progressError.set(null);
    this.analyticsService
      .getProgress(query)
      .pipe(
        catchError((error: unknown) => {
          this.progressError.set('تعذر تحميل بيانات تقدم الطلاب.');
          this.progressLoading.set(false);
          return throwError(() => error);
        }),
      )
      .subscribe({
        next: (response) => {
          this.progressTotalEnrollments.set(response.totalEnrollments);
          this.progressAverageCompletion.set(response.averageCompletion);
          this.progressAverageQuizScore.set(
            response.averageQuizScore === null ? null : Math.round(response.averageQuizScore),
          );
          this.progressAtRiskCount.set(response.atRiskCount);
          this.progressTotalFiltered.set(response.totalFilteredStudents);
          this.progressPage.set(response.page);
          this.progressTotalPages.set(response.totalPages);
          this.courseSummariesState.set(
            response.courseSummaries.map((summary) => ({
              courseId: summary.courseId,
              courseTitle: summary.courseTitle,
              studentCount: summary.studentCount,
              totalLessons: summary.totalLessons,
              averageCompletion: summary.averageCompletion,
              averageScore:
                summary.averageQuizScore === null ? null : Math.round(summary.averageQuizScore),
              pendingHomeworks: summary.pendingHomeworks,
            })),
          );
          this.progressRowsState.set(response.students.map((row) => this.mapProgressRow(row)));
          this.progressLoading.set(false);
        },
        error: () => undefined,
      });
  }

  loadMyProfile(): Observable<ApiTeacherProfile> {
    this.profileLoading.set(true);
    this.profileError.set(null);
    return this.teacherApi.getMyProfile().pipe(
      tap((profile) => {
        this.applyTeacherProfile(profile);
        this.profileLoading.set(false);
      }),
      catchError((error: unknown) => {
        this.profileError.set('تعذر تحميل ملفك الشخصي.');
        this.profileLoading.set(false);
        return throwError(() => error);
      }),
    );
  }

  saveMyProfile(input: UpdateTeacherProfileInput): Observable<ApiTeacherProfile> {
    return this.teacherApi.updateMyProfile(input).pipe(
      tap((profile) => this.applyTeacherProfile(profile)),
    );
  }

  uploadMyAvatar(file: File): Observable<ApiTeacherProfile> {
    return this.teacherApi.uploadMyAvatar(file).pipe(
      tap((profile) => this.applyTeacherProfile(profile)),
    );
  }

  private applyTeacherProfile(profile: ApiTeacherProfile): void {
    this.profileState.set({
      id: profile.id,
      firstName: profile.firstName,
      lastName: profile.lastName,
      image: profile.profileImageUrl ?? '',
      bio: profile.bio ?? '',
      specialization: profile.specialization ?? '',
      subject: profile.subject,
    });
    this.instructorDetailsState.set(
      (profile.teachingDetails ?? []).map((group) => ({
        title: group.title,
        badges: [...group.badges],
      })),
    );
  }

  readonly grades = computed<GradeSummary[]>(() => {
    const allGrades = [...STUDIO_GRADES, ...this.extraGradesState()];
    const courses = this.courses();
    const summaryByCourse = new Map(
      this.courseSummariesState().map((summary) => [summary.courseId, summary.studentCount]),
    );

    return allGrades.map((grade) => {
      const gradeCourses = courses.filter((course) => course.year === grade.label);
      const publishedCount = gradeCourses.filter(
        (course) => (course.status ?? 'Published') === 'Published',
      ).length;
      const draftCount = gradeCourses.filter((c) => c.status === 'Draft').length;
      const lectureCount = gradeCourses.reduce(
        (sum, course) => sum + course.sections.reduce((s, sec) => s + sec.lectures.length, 0),
        0,
      );
      const lessonCount = gradeCourses.reduce(
        (sum, course) =>
          sum +
          course.sections.reduce(
            (s, sec) => s + sec.lectures.reduce((l, lec) => l + lec.items.length, 0),
            0,
          ),
        0,
      );
      const studentCount = gradeCourses.reduce(
        (sum, course) => sum + (summaryByCourse.get(course.id) ?? 0),
        0,
      );

      return {
        ...grade,
        courseCount: gradeCourses.length,
        publishedCount,
        draftCount,
        lectureCount,
        lessonCount,
        studentCount,
      };
    });
  });

  readonly pendingSubmissionsCount = computed(
    () => this.submissions().filter((item) => item.status === 'Pending').length,
  );

  readonly publishedAssessmentsCount = computed(
    () => this.assessments().filter((item) => item.status === 'Published').length,
  );

  readonly publishedCoursesCount = computed(
    () => this.courses().filter((course) => (course.status ?? 'Published') === 'Published').length,
  );

  readonly totalEnrolledStudents = this.progressTotalEnrollments.asReadonly();

  readonly averageGradedScore = computed<number | null>(() => {
    const graded = this.submissions().filter(
      (item) => item.status === 'Graded' && item.score !== null && item.maxScore > 0,
    );
    if (!graded.length) return null;

    const totalPercent = graded.reduce(
      (sum, item) => sum + Math.round(((item.score ?? 0) / item.maxScore) * 100),
      0,
    );
    return Math.round(totalPercent / graded.length);
  });

  readonly averageCompletion = this.progressAverageCompletion.asReadonly();
  readonly averageStudentScore = this.progressAverageQuizScore.asReadonly();
  readonly atRiskCount = this.progressAtRiskCount.asReadonly();

  readonly totalLectureCount = computed(() =>
    this.courses().reduce(
      (sum, course) =>
        sum + course.sections.reduce((secSum, section) => secSum + section.lectures.length, 0),
      0,
    ),
  );

  readonly totalMaterialCount = computed(() =>
    this.courses().reduce(
      (sum, course) =>
        sum +
        course.sections.reduce(
          (secSum, section) =>
            secSum + section.lectures.reduce((lecSum, lec) => lecSum + lec.items.length, 0),
          0,
        ),
      0,
    ),
  );

  getGradeById(gradeId: string): GradeSummary | undefined {
    return this.grades().find((grade) => grade.id === gradeId);
  }

  getGradeIdByYear(year: string): string {
    return this.grades().find((grade) => grade.label === year)?.id ?? 'sec-3';
  }

  getCoursesByGradeId(gradeId: string): Course[] {
    const grade = this.getGradeById(gradeId);
    if (!grade) return [];
    return this.courses().filter((course) => course.year === grade.label);
  }

  addGradeTrack(input: {
    label: string;
    code: string;
    stage: 'المرحلة الإعدادية' | 'المرحلة الثانوية' | 'Preparatory' | 'Secondary';
    description: string;
  }): StudioGrade | null {
    const cleanLabel = input.label.trim();
    if (!cleanLabel) return null;

    const id = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (
      this.grades().some((g) => g.id === id || g.label.toLowerCase() === cleanLabel.toLowerCase())
    ) {
      return null;
    }

    const grade: StudioGrade = {
      id: id || `grade-${Date.now()}`,
      code: input.code.trim().toUpperCase() || 'TRK-01',
      label: cleanLabel,
      stage: input.stage,
      description:
        input.description.trim() || `منهج منظم وتقييمات لصف ${cleanLabel}.`,
      icon: 'heroBookOpenMicro',
      accentColor: 'blue',
    };

    this.extraGradesState.update((list) => [...list, grade]);
    return grade;
  }

  private mapSubmission(row: ApiHomeworkSubmission): StudentSubmission {
    return {
      id: row.id,
      assessmentId: row.lessonId,
      courseId: row.courseId,
      studentName: row.studentName,
      studentYear: findGrade(row.studentYear)?.label ?? row.studentYear,
      submittedAt: formatDateTime(row.submittedAt),
      status: row.status === 'GRADED' ? 'Graded' : 'Pending',
      score: row.score,
      maxScore: row.maxScore,
      feedback: row.feedback ?? '',
      answerSummary: `تم رفع الملف ${row.fileName}`,
      lessonTitle: row.lessonName,
      lectureTitle: row.sectionName ?? 'قسم',
      courseTitle: row.courseName,
      fileUrl: row.downloadUrl,
      fileName: row.fileName,
      fileSize: formatBytes(row.sizeBytes),
    };
  }

  private mapProgressRow(row: ApiInstructorStudentProgressRow): StudentCourseProgress {
    return {
      id: row.id,
      studentId: row.studentId,
      studentName: row.studentName,
      studentPhone: row.studentPhone,
      studentYear: findGrade(row.studentYear)?.label ?? row.studentYear,
      courseId: row.courseId,
      courseTitle: row.courseTitle,
      enrolledAt: formatDateTime(row.enrolledAt),
      completedLessons: row.completedLessons,
      totalLessons: row.totalLessons,
      completionPercent: row.completionPercent,
      quizAttempts: row.quizAttempts,
      averageScore: row.averageQuizScore === null ? null : Math.round(row.averageQuizScore),
      homeworkSubmittedCount: row.homeworkSubmittedCount,
      homeworkGradedCount: row.homeworkGradedCount,
      homeworkPendingCount: row.homeworkPendingCount,
      lastActive: formatDateTime(row.lastActivityAt ?? row.enrolledAt),
      engagement: mapEngagement(row.engagement),
    };
  }
}
