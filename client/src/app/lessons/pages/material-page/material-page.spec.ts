import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService, AuthUser } from '../../../auth/services/auth.service';
import { MaterialPage } from './material-page';

const SAMPLE_COURSE = {
  id: 'course-1',
  name: 'Calculus',
  description: 'Calculus fundamentals',
  grade: 'SEC_3',
  price: 250,
  coverImage: null,
  sections: [{ id: 'sec-1', courseId: 'course-1', name: 'Limits', position: 1 }],
  lessons: [
    {
      id: 'lesson-1',
      name: 'Intro to Limits',
      description: 'Video lesson',
      type: 'TUTORIAL',
      sectionId: 'sec-1',
      sectionName: 'Limits',
      position: 1,
      materialId: 'mat-1',
      courseId: 'course-1',
      objectKey: 'courses/course-1/tutorials/intro.mp4',
      url: null,
      contentType: 'video/mp4',
      sizeBytes: 1024,
    },
    {
      id: 'lesson-quiz',
      name: 'Limits Quiz',
      description: 'Quick check',
      type: 'QUIZ',
      sectionId: 'sec-1',
      sectionName: 'Limits',
      position: 2,
      materialId: 'quiz-1',
      courseId: 'course-1',
      objectKey: null,
      url: null,
      contentType: null,
      sizeBytes: null,
    },
    {
      id: 'lesson-hw',
      name: 'Limits Homework',
      description: 'Solve sheet 1',
      type: 'HOMEWORK',
      sectionId: 'sec-1',
      sectionName: 'Limits',
      position: 3,
      materialId: 'hw-1',
      courseId: 'course-1',
      objectKey: 'courses/course-1/hw1.pdf',
      url: null,
      contentType: 'application/pdf',
      sizeBytes: 2048,
    },
    {
      id: 'lesson-att',
      name: 'Summary Notes PDF',
      description: 'Printable formulas sheet',
      type: 'ATTACHMENT',
      sectionId: 'sec-1',
      sectionName: 'Limits',
      position: 4,
      materialId: 'att-1',
      courseId: 'course-1',
      objectKey: 'courses/course-1/attachments/b27620cd-6eaa-41b1-a572-42935ea841bb-summary-notes.pdf',
      url: null,
      contentType: 'application/pdf',
      sizeBytes: 4096,
    },
  ],
};

describe('MaterialPage role-specific endpoints', () => {
  let http: HttpTestingController;

  function setup(user: AuthUser | null, lessonId = 'lesson-1') {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ courseID: 'course-1', lessonId }));
    const userSignal = signal<AuthUser | null>(user);

    TestBed.configureTestingModule({
      imports: [MaterialPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable(), snapshot: { paramMap: paramMap$.value } } },
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    });

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MaterialPage);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => http.verify());

  it('uses student enrollment check, progress, watch, and completion endpoints for enrolled students', () => {
    const fixture = setup({
      id: 1,
      firstName: 'Sara',
      lastName: 'Student',
      phone: '01011111111',
      year: '3rd Secondary',
      role: 'STUDENT',
    });

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 2,
      completedLessons: 0,
      percentage: 0,
      completedLessonIds: [],
    });
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/watch').flush({
      lessonId: 'lesson-1',
      materialId: 'mat-1',
      objectKey: 'k',
      url: 'https://cdn.example.com/intro.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      expiresInSeconds: 900,
    });

    expect(fixture.componentInstance.previewMode()).toBe(false);
    expect(fixture.componentInstance.locked()).toBe(false);
    expect(fixture.componentInstance.watch()?.url).toBe('https://cdn.example.com/intro.mp4');
    expect(fixture.componentInstance.isCurrentLessonCompleted()).toBe(false);

    // Mark lesson complete via backend endpoint and refresh course progress
    fixture.componentInstance.markLessonComplete();
    const completeReq = http.expectOne('/api/v1/lessons/lesson-1/complete');
    expect(completeReq.request.method).toBe('PUT');
    completeReq.flush(null);

    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 2,
      completedLessons: 1,
      percentage: 50,
      completedLessonIds: ['lesson-1'],
    });
    expect(fixture.componentInstance.isCurrentLessonCompleted()).toBe(true);
  });

  it('submits student quiz answers to the backend and persists the graded score', () => {
    const fixture = setup(
      {
        id: 1,
        firstName: 'Sara',
        lastName: 'Student',
        phone: '01011111111',
        year: '3rd Secondary',
        role: 'STUDENT',
      },
      'lesson-quiz',
    );

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 2,
      completedLessons: 1,
      percentage: 50,
      completedLessonIds: ['lesson-1'],
    });
    http.expectOne('/api/v1/lessons/lesson-quiz/quiz').flush({
      lessonId: 'lesson-quiz',
      questions: [{ question: 'lim x->0 sin(x)/x?', choices: ['0', '1'], imageUrl: null }],
    });
    http
      .expectOne('/api/v1/lessons/lesson-quiz/quiz/results')
      .flush({ detail: 'Quiz result not found.' }, { status: 404, statusText: 'Not Found' });

    fixture.componentInstance.selectChoice(0, '1');
    fixture.componentInstance.submitQuiz();

    const submitReq = http.expectOne('/api/v1/lessons/lesson-quiz/quiz/submit');
    expect(submitReq.request.method).toBe('POST');
    expect(submitReq.request.body).toEqual({ answers: ['1'] });
    submitReq.flush({ score: 1, totalQuestions: 1 });

    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 2,
      completedLessons: 2,
      percentage: 100,
      completedLessonIds: ['lesson-1', 'lesson-quiz'],
    });

    expect(fixture.componentInstance.quizResult()).toEqual({ score: 1, totalQuestions: 1 });
    expect(fixture.componentInstance.isCurrentLessonCompleted()).toBe(true);
  });

  it('refreshes expired watch URL when media playback errors', () => {
    const fixture = setup({
      id: 1,
      firstName: 'Sara',
      lastName: 'Student',
      phone: '01011111111',
      year: '3rd Secondary',
      role: 'STUDENT',
    });

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 2,
      completedLessons: 0,
      percentage: 0,
      completedLessonIds: [],
    });
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/watch').flush({
      lessonId: 'lesson-1',
      materialId: 'mat-1',
      objectKey: 'k',
      url: 'https://cdn.example.com/expired.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      expiresInSeconds: 900,
    });

    fixture.componentInstance.onMediaError();
    expect(fixture.componentInstance.mediaError()).toBe(true);

    fixture.componentInstance.refreshMaterialUrl();
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/watch').flush({
      lessonId: 'lesson-1',
      materialId: 'mat-1',
      objectKey: 'k',
      url: 'https://cdn.example.com/fresh.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      expiresInSeconds: 900,
    });
    expect(fixture.componentInstance.mediaError()).toBe(false);
    expect(fixture.componentInstance.watch()?.url).toBe('https://cdn.example.com/fresh.mp4');
  });

  it('locks the lesson without calling watch when student is not enrolled', () => {
    const fixture = setup({
      id: 1,
      firstName: 'Sara',
      lastName: 'Student',
      phone: '01011111111',
      year: '3rd Secondary',
      role: 'STUDENT',
    });

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([]);

    http.expectNone('/api/v1/courses/course-1/lessons/lesson-1/watch');
    expect(fixture.componentInstance.locked()).toBe(true);
  });

  it('uses preview endpoint and never student watch/enrollment endpoints for teachers', () => {
    const fixture = setup({
      id: 2,
      firstName: 'Tarek',
      lastName: 'Teacher',
      phone: '01022222222',
      year: '',
      role: 'TEACHER',
    });

    http.expectOne('/api/v1/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/preview').flush({
      lessonId: 'lesson-1',
      materialId: 'mat-1',
      objectKey: 'k',
      url: 'https://cdn.example.com/preview.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      expiresInSeconds: 900,
    });

    http.expectNone('/api/v1/enrollments/me');
    http.expectNone('/api/v1/courses/course-1/lessons/lesson-1/watch');
    expect(fixture.componentInstance.previewMode()).toBe(true);
    expect(fixture.componentInstance.watch()?.url).toBe('https://cdn.example.com/preview.mp4');
  });

  it('uses quiz preview endpoint and never student quiz endpoint for admins', () => {
    const fixture = setup(
      {
        id: 3,
        firstName: 'Amira',
        lastName: 'Admin',
        phone: '01033333333',
        year: '',
        role: 'ADMIN',
      },
      'lesson-quiz',
    );

    http.expectOne('/api/v1/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/courses/course-1/quizzes/lesson-quiz/preview').flush({
      id: 'quiz-1',
      lessonId: 'lesson-quiz',
      courseId: 'course-1',
      name: 'Limits Quiz',
      questions: [{ question: 'lim x->0 sin(x)/x?', choices: ['0', '1'], correctAnswer: '1' }],
    });

    http.expectNone('/api/v1/enrollments/me');
    http.expectNone('/api/v1/lessons/lesson-quiz/quiz');
    expect(fixture.componentInstance.previewMode()).toBe(true);
    expect(fixture.componentInstance.quizPreview()?.questions.length).toBe(1);
  });

  it('loads, uploads, and displays student homework submission for homework lessons', () => {
    const fixture = setup(
      {
        id: 1,
        firstName: 'Sara',
        lastName: 'Student',
        phone: '01011111111',
        year: '3rd Secondary',
        role: 'STUDENT',
      },
      'lesson-hw',
    );

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 3,
      completedLessons: 0,
      percentage: 0,
      completedLessonIds: [],
    });
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-hw/watch').flush({
      lessonId: 'lesson-hw',
      materialId: 'hw-1',
      objectKey: 'courses/course-1/hw1.pdf',
      url: 'https://cdn.example.com/hw1.pdf',
      contentType: 'application/pdf',
      sizeBytes: 2048,
      expiresInSeconds: 900,
    });
    http
      .expectOne('/api/v1/lessons/lesson-hw/homework/submission/me')
      .flush({ detail: 'Not found' }, { status: 404, statusText: 'Not Found' });

    expect(fixture.componentInstance.homeworkSubmission()).toBeNull();

    const file = new File(['%PDF-1.4'], 'solution.pdf', { type: 'application/pdf' });
    fixture.componentInstance.onHomeworkFileSelected({
      target: { files: [file], value: 'solution.pdf' },
    } as unknown as Event);

    const uploadReq = http.expectOne('/api/v1/lessons/lesson-hw/homework/submission');
    expect(uploadReq.request.method).toBe('POST');
    uploadReq.flush({
      id: '42',
      courseId: 'course-1',
      courseName: 'Calculus',
      sectionName: 'Limits',
      lessonId: 'lesson-hw',
      lessonName: 'Limits Homework',
      studentId: 1,
      studentName: 'Sara Student',
      studentYear: 'SEC_3',
      fileName: 'solution.pdf',
      contentType: 'application/pdf',
      sizeBytes: 1024,
      downloadUrl: '/api/v1/homework-submissions/42/file',
      status: 'SUBMITTED',
      score: null,
      maxScore: 20,
      feedback: null,
      submittedAt: '2026-04-03T10:00:00',
      gradedAt: null,
    });
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 3,
      completedLessons: 1,
      percentage: 33,
      completedLessonIds: ['lesson-hw'],
    });

    expect(fixture.componentInstance.homeworkSubmission()?.fileName).toBe('solution.pdf');
    expect(fixture.componentInstance.isCurrentLessonCompleted()).toBe(true);
  });

  it('renders the course table-of-contents sidebar and embeds PDF attachments inline in the theater', () => {
    const fixture = setup(
      {
        id: 1,
        firstName: 'Sara',
        lastName: 'Student',
        phone: '01011111111',
        year: '3rd Secondary',
        role: 'STUDENT',
      },
      'lesson-att',
    );

    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 4,
      completedLessons: 1,
      percentage: 25,
      completedLessonIds: ['lesson-1'],
    });
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-att/watch').flush({
      lessonId: 'lesson-att',
      materialId: 'att-1',
      objectKey: 'courses/course-1/attachments/b27620cd-6eaa-41b1-a572-42935ea841bb-summary-notes.pdf',
      url: 'https://cdn.example.com/summary-notes.pdf',
      contentType: 'application/pdf',
      sizeBytes: 4096,
      expiresInSeconds: 900,
    });
    fixture.detectChanges();

    // Table of contents aside is visible with sections & lessons
    const toc = fixture.nativeElement.querySelector('#course-toc-sidebar') as HTMLElement | null;
    expect(toc).not.toBeNull();
    expect(toc?.textContent).toContain('محتوى الكورس');
    expect(toc?.textContent).toContain('Limits');
    expect(toc?.textContent).toContain('Summary Notes PDF');
    expect(toc?.textContent).toContain('قيد العرض');

    // Attachment renders inline inside an iframe with PDF toolbar hidden and no raw download links for students
    const iframe = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement | null;
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toContain('#toolbar=0&navpanes=0');
    expect(fixture.nativeElement.querySelector('a[download]')).toBeNull();
    expect(fixture.componentInstance.materialRenderKind()).toBe('pdf');
    expect(fixture.componentInstance.materialFileName()).toBe('summary-notes.pdf');
    expect(fixture.nativeElement.textContent).toContain('summary-notes.pdf');
    expect(fixture.nativeElement.textContent).toContain('01011111111');
  });

  it('hardens student video player with nodownload, disablePictureInPicture, and moving student watermark', () => {
    const fixture = setup(
      {
        id: 1,
        firstName: 'Sara',
        lastName: 'Student',
        phone: '01011111111',
        year: 'الثالث الثانوي',
        role: 'STUDENT',
      },
      'lesson-1',
    );
    http.expectOne('/api/v1/catalog/courses/course-1').flush(SAMPLE_COURSE);
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 9, courseId: 'course-1' }]);
    http.expectOne('/api/v1/courses/course-1/progress').flush({
      courseId: 'course-1',
      totalLessons: 4,
      completedLessons: 1,
      percentage: 25,
      completedLessonIds: ['lesson-1'],
    });
    http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/watch').flush({
      lessonId: 'lesson-1',
      materialId: 'vid-1',
      objectKey: null,
      url: '/api/v1/courses/course-1/lessons/lesson-1/stream?st=signed-token',
      contentType: 'video/mp4',
      sizeBytes: 102400,
      expiresInSeconds: 180,
    });
    fixture.detectChanges();

    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement | null;
    expect(video).not.toBeNull();
    expect(video?.getAttribute('controlsList')).toContain('nodownload');
    expect(video?.hasAttribute('disablePictureInPicture')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('corex64 · Sara Student · 01011111111');
  });
});
