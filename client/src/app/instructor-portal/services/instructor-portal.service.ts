import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/services/auth.service';
import type { Instructor, InstructorDetailGroup } from '../../data/mock-data';
import { Course } from '../../courses/models/course.model';
import { InstructorCourseStore } from '../../courses/api/instructor-course.store';
import { CourseService } from '../../courses/services/course.service';
import {
  STUDIO_GRADES,
} from '../../data/mock-data';
import { HomeworkService } from '../../lessons/services/homework.service';
import {
  AssessmentStatus,
  InstructorAssessment,
  StudentCourseProgress,
  StudentSubmission,
  StudioGrade,
} from '../models/instructor-portal.model';

export interface GradeSummary extends StudioGrade {
  courseCount: number;
  publishedCount: number;
  draftCount: number;
  lectureCount: number;
  lessonCount: number;
  studentCount: number;
}

@Injectable({
  providedIn: 'root',
})
export class InstructorPortalService {
  private readonly courseStore = inject(InstructorCourseStore);
  private readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly homeworkService = inject(HomeworkService);

  private readonly profileState = signal({ image: '', bio: '' });
  private readonly instructorDetailsState = signal<InstructorDetailGroup[]>([]);
  private readonly progressState = signal<StudentCourseProgress[]>([]);
  private readonly extraGradesState = signal<StudioGrade[]>([]);

  /** Homework lessons surface as graded assessments, so their uploads land here. */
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

  private readonly homeworkSubmissionRows = computed<StudentSubmission[]>(() =>
    this.homeworkService.submissions().map((item) => ({
      id: item.id,
      assessmentId: item.lessonId,
      courseId: item.courseId,
      studentName: item.studentName,
      studentYear: item.studentYear,
      submittedAt: item.submittedAt,
      status: item.status,
      score: item.score,
      maxScore: item.maxScore,
      feedback: item.feedback,
      answerSummary: item.fileName ? `Uploaded ${item.fileName}` : 'Uploaded homework PDF',
      lessonTitle: item.lessonTitle,
      lectureTitle: item.lectureTitle,
      courseTitle: item.courseTitle,
      fileUrl: item.fileUrl,
      fileName: item.fileName,
      fileSize: item.fileSize,
    })),
  );

  /** Uploaded homework PDFs waiting on the instructor's grading queue. */
  readonly homeworkSubmissions = this.homeworkSubmissionRows;
  readonly pendingHomeworkCount = computed(
    () => this.homeworkSubmissionRows().filter((item) => item.status === 'Pending').length,
  );

  readonly instructor = computed<Instructor>(() => ({
    username: this.auth.user()?.phone ?? '',
    name: [this.auth.user()?.firstName, this.auth.user()?.lastName].filter(Boolean).join(' ') || 'Teacher',
    image: this.profileState().image,
    bio: this.profileState().bio,
    subject: 'math',
  }));
  readonly instructorDetails = this.instructorDetailsState.asReadonly();
  readonly courses = this.courseService.courses;
  readonly assessments = this.homeworkAssessments;
  readonly submissions = this.homeworkSubmissionRows;
  readonly studentProgress = this.progressState.asReadonly();


  updateInstructorProfile(profile: Pick<Instructor, 'name' | 'image' | 'bio'>, details: InstructorDetailGroup[]): void {
    // The name is owned by the authenticated account; only non-auth profile metadata is editable here.
    this.profileState.set({ image: profile.image, bio: profile.bio });
    this.instructorDetailsState.set(details.map((group) => ({ ...group, badges: [...group.badges] })));
  }

  readonly grades = computed<GradeSummary[]>(() => {
    const allGrades = [...STUDIO_GRADES, ...this.extraGradesState()];
    const courses = this.courses();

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
      const studentCount = 0; // Student enrollment is not connected to a real endpoint yet.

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

  readonly totalEnrolledStudents = computed(() => 0);

  readonly averageGradedScore = computed(() => {
    const graded = this.submissions().filter(
      (item) => item.status === 'Graded' && item.score !== null && item.maxScore > 0,
    );
    if (!graded.length) return 0;

    const totalPercent = graded.reduce(
      (sum, item) => sum + Math.round(((item.score ?? 0) / item.maxScore) * 100),
      0,
    );
    return Math.round(totalPercent / graded.length);
  });

  readonly averageCompletion = computed(() => {
    const rows = this.progressState();
    if (!rows.length) return 0;

    return Math.round(rows.reduce((sum, item) => sum + item.completionPercent, 0) / rows.length);
  });

  readonly averageStudentScore = computed(() => {
    const rows = this.progressState();
    if (!rows.length) return 0;

    return Math.round(rows.reduce((sum, item) => sum + item.averageScore, 0) / rows.length);
  });

  readonly atRiskCount = computed(
    () => this.progressState().filter((item) => item.engagement === 'At Risk').length,
  );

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
    stage: 'Preparatory' | 'Secondary';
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
        input.description.trim() || `Structured curriculum and assessments for ${cleanLabel}.`,
      icon: 'heroBookOpenMicro',
      accentColor: 'blue',
    };

    this.extraGradesState.update((list) => [...list, grade]);
    return grade;
  }

  gradeSubmission(submissionId: string, score: number, feedback: string): boolean {
    return this.homeworkService.grade(submissionId, score, feedback);
  }

  saveStudentNote(progressId: string, note: string): void {
    const cleanNote = note.trim();
    this.progressState.update((list) =>
      list.map((row) =>
        row.id === progressId ? { ...row, instructorNote: cleanNote || undefined } : row,
      ),
    );
  }

  syncCourseTitle(courseId: string, title: string): void {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    this.progressState.update((list) =>
      list.map((item) =>
        item.courseId === courseId ? { ...item, courseTitle: cleanTitle } : item,
      ),
    );
  }
}
