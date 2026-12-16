import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/services/auth.service';
import { ApiGradeOption, ApiMaterial } from '../../courses/models/course-api.model';
import { Course } from '../../courses/models/course.model';
import { CourseApiService } from '../../courses/services/course-api.service';
import { TeacherApiService } from './teacher-api.service';
import {
  adaptApiCourse,
  apiStatusFromUi,
  gradeFromYear,
  subjectFromDisplay,
} from '../../courses/services/course-api.adapter';
import { CourseService, CreateCourseInput } from '../../courses/services/course.service';
import {
  INSTRUCTOR_DETAILS,
  INSTRUCTORS,
  MOCK_INSTRUCTOR_ASSESSMENTS,
  MOCK_STUDENT_PROGRESS,
  MOCK_STUDENT_SUBMISSIONS,
  STUDIO_GRADES,
  Instructor,
  InstructorDetailGroup,
} from '../../data/mock-data';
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
        this.instructorState.update((instructor) =>
          instructor.name === name ? instructor : { ...instructor, name },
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
      const name = `${profile.firstName} ${profile.lastName}`.trim();
      this.instructorState.update((instructor) => ({
        ...instructor,
        name: name || instructor.name,
        bio: profile.bio ?? instructor.bio,
      }));
    } catch {
      // Keep the locally seeded profile when the teacher endpoint is unavailable.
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

  private readonly instructorState = signal<Instructor>(structuredClone(INSTRUCTORS[0]));
  private readonly instructorDetailsState = signal<InstructorDetailGroup[]>(
    structuredClone(INSTRUCTOR_DETAILS),
  );
  private readonly assessmentsState = signal<InstructorAssessment[]>(
    structuredClone(MOCK_INSTRUCTOR_ASSESSMENTS),
  );
  private readonly submissionsState = signal<StudentSubmission[]>(
    structuredClone(MOCK_STUDENT_SUBMISSIONS),
  );
  private readonly progressState = signal<StudentCourseProgress[]>(
    structuredClone(MOCK_STUDENT_PROGRESS),
  );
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

  readonly instructor = this.instructorState.asReadonly();
  readonly instructorDetails = this.instructorDetailsState.asReadonly();
  readonly courses = this.courseService.courses;
  readonly assessments = computed<InstructorAssessment[]>(() => [
    ...this.homeworkAssessments(),
    ...this.assessmentsState(),
  ]);
  readonly submissions = computed<StudentSubmission[]>(() => [
    ...this.homeworkSubmissionRows(),
    ...this.submissionsState(),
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

  createAssessment(input: CreateAssessmentInput): InstructorAssessment | null {
    const course = this.courseService.getCourseById(input.courseId);
    const cleanTitle = input.title.trim();

    if (!course || !cleanTitle) return null;

    const assessment: InstructorAssessment = {
      id: `assess-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      courseId: course.id,
      courseTitle: course.title,
      title: cleanTitle,
      type: input.type,
      dueDate: input.dueDate.trim() || 'Dec 30, 2026',
      durationMinutes: Math.max(5, Math.round(input.durationMinutes || 30)),
      maxScore: Math.max(1, Math.round(input.maxScore || 20)),
      status: input.status,
      questions: [],
    };

    this.assessmentsState.update((list) => [assessment, ...list]);
    return assessment;
  }

  setAssessmentStatus(assessmentId: string, status: AssessmentStatus): void {
    this.assessmentsState.update((list) =>
      list.map((item) => (item.id === assessmentId ? { ...item, status } : item)),
    );
  }

  addQuestion(assessmentId: string, input: CreateQuestionInput): AssessmentQuestion | null {
    const cleanPrompt = input.prompt.trim();
    const cleanOptions = input.options.map((opt) => opt.trim()).filter(Boolean);

    if (!cleanPrompt || cleanOptions.length < 2) return null;

    const question: AssessmentQuestion = {
      id: `q-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      prompt: cleanPrompt,
      points: Math.max(1, Math.round(input.points || 10)),
      options: cleanOptions,
      correctOptionIndex: Math.min(Math.max(0, input.correctOptionIndex), cleanOptions.length - 1),
    };

    this.assessmentsState.update((list) =>
      list.map((item) =>
        item.id === assessmentId ? { ...item, questions: [...item.questions, question] } : item,
      ),
    );

    return question;
  }

  gradeSubmission(submissionId: string, score: number, feedback: string): boolean {
    if (this.homeworkService.submissions().some((item) => item.id === submissionId)) {
      return this.homeworkService.grade(submissionId, score, feedback);
    }

    const target = this.submissionsState().find((item) => item.id === submissionId);
    if (!target) return false;

    const boundedScore = Math.min(target.maxScore, Math.max(0, Math.round(score)));
    const cleanFeedback = feedback.trim();

    this.submissionsState.update((list) =>
      list.map((item) =>
        item.id === submissionId
          ? {
              ...item,
              score: boundedScore,
              feedback: cleanFeedback,
              status: 'Graded',
            }
          : item,
      ),
    );

    return true;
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

    this.assessmentsState.update((list) =>
      list.map((item) =>
        item.courseId === courseId ? { ...item, courseTitle: cleanTitle } : item,
      ),
    );
    this.progressState.update((list) =>
      list.map((item) =>
        item.courseId === courseId ? { ...item, courseTitle: cleanTitle } : item,
      ),
    );
  }
}
