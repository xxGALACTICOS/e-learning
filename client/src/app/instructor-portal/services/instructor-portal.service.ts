import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/services/auth.service';
import { ApiGradeOption, ApiMaterial } from '../../courses/models/course-api.model';
import { Course } from '../../courses/models/course.model';
import { CourseApiService } from '../../courses/services/course-api.service';
import {
  ApiTeacherProfile,
  ApiUpdateTeacherProfilePayload,
  TeacherApiService,
} from './teacher-api.service';
import {
  adaptApiCourse,
  apiStatusFromUi,
  GRADE_TO_YEAR,
  gradeFromYear,
  subjectFromDisplay,
} from '../../courses/services/course-api.adapter';
import { ApiHomeworkSubmission, ApiSubject } from '../../courses/models/course-api.model';
import { CourseService, CreateCourseInput } from '../../courses/services/course.service';
import {
  INSTRUCTOR_DETAILS,
  STUDIO_GRADES,
} from '../../shared/constants/catalog.constants';
import type { Instructor, InstructorDetailGroup } from '../../instructors/models/instructor.model';
import { HomeworkService } from '../../lessons/services/homework.service';
import {
  AssessmentQuestion,
  AssessmentStatus,
  AssessmentType,
  InstructorAssessment,
  StudentCourseProgress,
  StudentSubmission,
  StudioGrade,
} from '../models/instructor-portal.model';

const API_SUBJECT_TO_INSTRUCTOR: Record<ApiSubject, Instructor['subject']> = {
  MATHEMATICS: 'math',
  SCIENCE: 'science',
  ENGLISH: 'english',
  ARABIC: 'arabic',
  SOCIAL_STUDIES: 'history',
};

function usernameFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatSubmittedAt(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

function adaptHomeworkSubmission(item: ApiHomeworkSubmission): StudentSubmission {
  const maxScore = item.maxScore ?? 20;
  return {
    id: item.id,
    assessmentId: item.lessonId,
    courseId: item.courseId,
    studentName: item.studentName || 'Student',
    studentYear: GRADE_TO_YEAR[item.studentYear as keyof typeof GRADE_TO_YEAR] ?? item.studentYear ?? '',
    submittedAt: formatSubmittedAt(item.submittedAt),
    status: item.status,
    score: item.score,
    maxScore,
    feedback: item.feedback ?? '',
    answerSummary: item.fileName
      ? `Uploaded ${item.fileName}`
      : item.content?.trim() || 'Submitted homework',
    lessonTitle: item.lessonTitle,
    lectureTitle: item.lectureTitle,
    courseTitle: item.courseTitle,
    fileUrl: item.fileUrl ?? undefined,
    fileName: item.fileName ?? undefined,
    fileSize: item.fileSize ?? undefined,
  };
}

export interface GradeSummary extends StudioGrade {
  courseCount: number;
  publishedCount: number;
  draftCount: number;
  lectureCount: number;
  lessonCount: number;
  studentCount: number;
}

export interface CreateAssessmentInput {
  courseId: string;
  title: string;
  type: AssessmentType;
  dueDate: string;
  durationMinutes: number;
  maxScore: number;
  status: AssessmentStatus;
}

export interface CreateQuestionInput {
  prompt: string;
  points: number;
  options: string[];
  correctOptionIndex: number;
}

@Injectable({
  providedIn: 'root',
})
export class InstructorPortalService {
  private readonly courseService = inject(CourseService);
  private readonly homeworkService = inject(HomeworkService);
  private readonly api = inject(CourseApiService);
  private readonly teacherApi = inject(TeacherApiService);
  private readonly auth = inject(AuthService);

  readonly coursesLoading = signal(false);
  readonly coursesError = signal<string | null>(null);

  /**
   * Loads the signed-in instructor's courses (and their lessons) from the backend
   * and replaces the in-memory course store with the server data.
   */
  async loadInstructorCourses(): Promise<void> {
    this.coursesLoading.set(true);
    this.coursesError.set(null);
    try {
      const session = this.auth.user();
      if (session) {
        const name = `${session.firstName} ${session.lastName}`.trim();
        const username = usernameFromName(name);
        this.instructorState.update((instructor) =>
          instructor.name === name && instructor.username === username
            ? instructor
            : { ...instructor, name, username },
        );
      }
      const courses = await this.api.listMyCourses();
      const adapted = await Promise.all(
        courses.map(async (course) => {
          const full = await this.api.getCourse(course.id).catch(() => null);
          return adaptApiCourse(full ?? course, full?.lessons ?? []);
        }),
      );
      this.courseService.setApiCourses(adapted);
    } catch {
      this.coursesError.set('Could not load your courses. Please check your connection and retry.');
    } finally {
      this.coursesLoading.set(false);
    }
  }

  /** Admin view: loads every course across all instructors (with lessons) into the store. */
  async loadAllCourses(): Promise<void> {
    this.coursesLoading.set(true);
    this.coursesError.set(null);
    try {
      const courses = await this.api.listAllCourses();
      const adapted = await Promise.all(
        courses.map(async (course) => {
          const full = await this.api.getCourse(course.id).catch(() => null);
          return adaptApiCourse(full ?? course, full?.lessons ?? []);
        }),
      );
      this.courseService.setApiCourses(adapted);
    } catch {
      this.coursesError.set('Could not load courses. Please check your connection and retry.');
    } finally {
      this.coursesLoading.set(false);
    }
  }

  /** Fetches one course + its lessons + materials from the backend and updates the store. */
  async loadCourse(courseId: string): Promise<Course | null> {
    try {
      const [course, materials] = await Promise.all([
        this.api.getCourse(courseId),
        this.api.listCourseMaterials(courseId).catch(() => []),
      ]);
      this.materialsState.set(materials);
      const adapted = adaptApiCourse(course, course.lessons ?? []);
      this.courseService.upsertApiCourse(adapted);
      return adapted;
    } catch {
      return null;
    }
  }

  /** Loads the signed-in teacher profile (`GET /api/v1/teachers/me`) into the portal state. */
  async loadTeacherProfile(): Promise<void> {
    try {
      const profile = await this.teacherApi.getMyProfile();
      this.applyTeacherProfile(profile);
    } catch {
      // Leave the signed-in session details in place when the endpoint is unavailable.
    }
  }

  private applyTeacherProfile(profile: ApiTeacherProfile): void {
    const name = `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim();
    this.instructorState.update((instructor) => {
      const nextName = name || instructor.name;
      const username = usernameFromName(nextName);
      return {
        ...instructor,
        name: nextName,
        username: username || instructor.username,
        bio: profile.bio ?? instructor.bio,
        image: profile.image?.trim() || instructor.image,
        subject: profile.subject
          ? (API_SUBJECT_TO_INSTRUCTOR[profile.subject] ?? instructor.subject)
          : instructor.subject,
      };
    });
  }

  /** Persists the signed-in teacher's profile via `PATCH /api/v1/teachers/me`. */
  async saveInstructorProfile(
    payload: ApiUpdateTeacherProfilePayload,
  ): Promise<ApiTeacherProfile> {
    const profile = await this.teacherApi.updateMyProfile(payload);
    this.applyTeacherProfile(profile);
    return profile;
  }

  /** Loads homework submissions for grading from the backend. */
  async loadSubmissions(courseId?: string): Promise<void> {
    try {
      const submissions = courseId
        ? await this.api.listCourseHomeworkSubmissions(courseId)
        : await this.api.listAllHomeworkSubmissions();
      this.backendSubmissionsState.set(submissions.map(adaptHomeworkSubmission));
    } catch {
      this.backendSubmissionsState.set([]);
    }
  }

  /** Loads student progress rows for the instructor progress dashboard. */
  async loadProgress(courseId?: string): Promise<void> {
    try {
      const rows = await this.api.getInstructorProgress(courseId);
      this.progressState.set(
        rows.map((row) => ({
          id: String(row.id),
          studentName: row.studentName,
          studentYear: GRADE_TO_YEAR[row.studentYear] ?? row.studentYear,
          courseId: row.courseId,
          courseTitle: row.courseTitle,
          completedLessons: row.completedLessons,
          totalLessons: row.totalLessons,
          completionPercent: row.completionPercent,
          averageScore: row.averageScore,
          timeSpentHours: 0,
          lastActive: '',
          engagement: row.engagement,
        })),
      );
    } catch {
      this.progressState.set([]);
    }
  }

  private readonly apiGradesState = signal<ApiGradeOption[]>([]);
  readonly apiGrades = this.apiGradesState.asReadonly();
  private readonly materialsState = signal<ApiMaterial[]>([]);
  readonly materials = this.materialsState.asReadonly();

  /** Loads grades that currently have courses from the backend. */
  async loadGrades(): Promise<ApiGradeOption[]> {
    try {
      const grades = await this.api.listGrades();
      this.apiGradesState.set(grades);
      return grades;
    } catch {
      return [];
    }
  }

  /** Loads backend course materials metadata for the teacher/admin catalogs. */
  async loadAllMaterials(): Promise<void> {
    try {
      this.materialsState.set(await this.api.listAllMaterials());
    } catch {
      // Metadata only; ignore failures to keep the editor usable.
    }
  }

  /** Creates or updates a course through the backend, then stores the fresh copy. */
  async saveCourse(courseId: string | null, input: CreateCourseInput): Promise<Course> {
    const grade = gradeFromYear(input.year);
    if (!grade) {
      throw new Error('Select a supported academic year.');
    }
    const payload = {
      name: input.title.trim(),
      description: input.description.trim(),
      grade,
      price: input.price ?? 150,
      coverImage: input.image?.trim() || null,
      subject: subjectFromDisplay(input.subject),
      status: apiStatusFromUi(input.status),
      code: input.code?.trim() || null,
    };

    const saved = courseId
      ? await this.api.updateCourse(courseId, payload)
      : await this.api.createCourse(payload);
    const adapted = await this.loadCourse(saved.id);
    return adapted ?? adaptApiCourse(saved, []);
  }

  async deleteCourse(courseId: string): Promise<void> {
    await this.api.deleteCourse(courseId);
    this.courseService.removeCourseById(courseId);
  }

  private readonly instructorState = signal<Instructor>({
    username: '',
    name: '',
    image: '',
    bio: '',
    subject: 'math',
  });
  private readonly instructorDetailsState = signal<InstructorDetailGroup[]>(
    INSTRUCTOR_DETAILS.map((group) => ({ title: group.title, badges: [] })),
  );
  private readonly backendSubmissionsState = signal<StudentSubmission[] | null>(null);
  private readonly progressState = signal<StudentCourseProgress[]>([]);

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

  private readonly homeworkSubmissionRows = computed<StudentSubmission[]>(() => {
    const remote = this.backendSubmissionsState();
    if (remote !== null) return remote;
    return this.homeworkService.submissions().map((item) => ({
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
    }));
  });

  /** Uploaded homework PDFs waiting on the instructor's grading queue. */
  readonly homeworkSubmissions = this.homeworkSubmissionRows;
  readonly pendingHomeworkCount = computed(
    () => this.homeworkSubmissionRows().filter((item) => item.status === 'Pending').length,
  );

  readonly instructor = this.instructorState.asReadonly();
  readonly instructorDetails = this.instructorDetailsState.asReadonly();
  readonly courses = this.courseService.courses;
  readonly assessments = computed<InstructorAssessment[]>(() => [
    ...this.homeworkAssessments(),
  ]);
  readonly submissions = computed<StudentSubmission[]>(() => [
    ...this.homeworkSubmissionRows(),
  ]);
  readonly studentProgress = this.progressState.asReadonly();

  updateInstructorProfile(
    profile: Pick<Instructor, 'name' | 'image' | 'bio'>,
    details: InstructorDetailGroup[],
  ): void {
    this.instructorState.update((instructor) => ({ ...instructor, ...profile }));
    this.instructorDetailsState.set(
      details.map((group) => ({ ...group, badges: [...group.badges] })),
    );
  }

  readonly grades = computed<GradeSummary[]>(() => {
    const courses = this.courses();

    return STUDIO_GRADES.map((grade) => {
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
        (sum, course) => sum + (course.enrolledStudents ?? 0),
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

  readonly totalEnrolledStudents = computed(() =>
    this.courses().reduce((sum, course) => sum + (course.enrolledStudents ?? 0), 0),
  );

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

  async gradeSubmission(
    submissionId: string,
    score: number,
    feedback: string,
  ): Promise<boolean> {
    try {
      const updated = await this.api.gradeHomework(submissionId, {
        score: Math.max(0, Math.round(score)),
        feedback: feedback.trim(),
      });
      const mapped = adaptHomeworkSubmission(updated);
      this.backendSubmissionsState.update((list) =>
        (list ?? []).map((item) => (item.id === mapped.id ? mapped : item)),
      );
      return true;
    } catch {
      return false;
    }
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
