import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../../../auth/services/auth.service';
import { StudentLearningService } from '../../../courses/api/student-learning.service';
import { ProfilePage } from './profile-page';

const STUDENT_USER: AuthUser = {
  id: 7,
  firstName: 'Salma',
  lastName: 'Nabil',
  phone: '01099887766',
  year: '3rd Secondary',
  role: 'STUDENT',
};

describe('ProfilePage', () => {
  let fixture: ComponentFixture<ProfilePage>;
  let component: ProfilePage;
  let http: HttpTestingController;
  let learning: StudentLearningService;

  beforeEach(async () => {
    const userSignal = signal<AuthUser | null>(STUDENT_USER);
    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: userSignal.asReadonly(),
            isLoggedIn: () => userSignal() !== null,
            logout: async () => undefined,
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    learning = TestBed.inject(StudentLearningService);
    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('loads real student profile, enrolled courses, completion percentages, and quiz grades from backend APIs', () => {
    http.expectOne('/api/v1/students/me').flush({
      id: 7,
      firstName: 'Salma',
      lastName: 'Nabil',
      phone: '01099887766',
      year: 'SEC_3',
    });
    http.expectOne('/api/v1/students/me/dashboard').flush({
      enrolledCourses: 1,
      overallProgress: 50,
      completedQuizzes: 1,
      courses: [
        {
          courseId: 'course-real-1',
          courseName: 'Real Calculus Course',
          coverImage: null,
          totalLessons: 4,
          completedLessons: 2,
          progress: 50,
          completedQuizzes: 1,
          averageGrade: 80,
        },
      ],
    });
    http.expectOne('/api/v1/students/me/quiz-results').flush([
      {
        id: 101,
        courseId: 'course-real-1',
        courseName: 'Real Calculus Course',
        lessonId: 'lesson-q1',
        lessonName: 'Limits Checkpoint',
        score: 4,
        totalQuestions: 5,
        percentage: 80,
        submittedAt: '2026-12-17T12:00:00',
      },
    ]);
    http.expectOne('/api/v1/students/me/homework-submissions').flush([
      {
        id: '501',
        courseId: 'course-real-1',
        courseName: 'Real Calculus Course',
        sectionName: 'Week 1',
        lessonId: 'lesson-hw-1',
        lessonName: 'Limits Sheet 1',
        studentId: 7,
        studentName: 'Salma Nabil',
        studentYear: 'SEC_3',
        fileName: 'salma-sheet1.pdf',
        contentType: 'application/pdf',
        sizeBytes: 2048,
        downloadUrl: '/api/v1/homework-submissions/501/file',
        status: 'GRADED',
        score: 18,
        maxScore: 20,
        feedback: 'Great derivation steps.',
        submittedAt: '2026-12-17T10:00:00',
        gradedAt: '2026-12-17T14:00:00',
      },
    ]);

    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.overallProgress()).toBe(50);
    expect(component.courseProgress()).toHaveLength(1);
    expect(component.courseProgress()[0].title).toBe('Real Calculus Course');
    expect(component.analytics().averageHomeworkPercent).toBe(90);
    expect(fixture.nativeElement.textContent).toContain('Real Calculus Course');
    expect(fixture.nativeElement.textContent).toContain('نسبة الإنجاز الكلية');
    expect(fixture.nativeElement.textContent).toContain('دقة الاختبارات');
    expect(fixture.nativeElement.textContent).toContain('أداء الواجبات');

    component.selectTab('homeworks');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Limits Sheet 1');
    expect(fixture.nativeElement.textContent).toContain('Great derivation steps.');
    expect(fixture.nativeElement.textContent).toContain('18 / 20');

    component.selectTab('grades');
    fixture.detectChanges();
    expect(component.averageGrade()).toBe(80);
    expect(fixture.nativeElement.textContent).toContain('Limits Checkpoint');
    expect(fixture.nativeElement.textContent).toContain('80%');
  });

  it('handles students with zero enrollments and zero quiz results gracefully', () => {
    http.expectOne('/api/v1/students/me').flush({
      id: 7,
      firstName: 'Salma',
      lastName: 'Nabil',
      phone: '01099887766',
      year: 'SEC_3',
    });
    http.expectOne('/api/v1/students/me/dashboard').flush({
      enrolledCourses: 0,
      overallProgress: 0,
      completedQuizzes: 0,
      courses: [],
    });
    http.expectOne('/api/v1/students/me/quiz-results').flush([]);
    http.expectOne('/api/v1/students/me/homework-submissions').flush([]);

    fixture.detectChanges();

    expect(component.courseProgress()).toEqual([]);
    expect(component.averageGrade()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('لم تشترك في أي كورسات بعد');

    component.selectTab('homeworks');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('لا توجد واجبات مسلّمة بعد');

    component.selectTab('grades');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('لا توجد نتائج اختبارات بعد');
  });

  it('shows a visible error state on API failure and refreshes after learning activity', () => {
    const profileReq = http.expectOne('/api/v1/students/me');
    const dashboardReq = http.expectOne('/api/v1/students/me/dashboard');
    const quizReq = http.expectOne('/api/v1/students/me/quiz-results');
    const hwReq = http.expectOne('/api/v1/students/me/homework-submissions');
    profileReq.flush({}, { status: 500, statusText: 'Server Error' });
    expect(dashboardReq.cancelled).toBe(true);
    expect(quizReq.cancelled).toBe(true);
    expect(hwReq.cancelled).toBe(true);

    fixture.detectChanges();
    expect(component.error()).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('حاول مرة أخرى');

    // Triggering learning activity automatically reloads profile dashboard data
    learning.notifyActivity();
    TestBed.flushEffects();

    http.expectOne('/api/v1/students/me').flush({
      id: 7,
      firstName: 'Salma',
      lastName: 'Nabil',
      phone: '01099887766',
      year: 'SEC_3',
    });
    http.expectOne('/api/v1/students/me/dashboard').flush({
      enrolledCourses: 1,
      overallProgress: 100,
      completedQuizzes: 0,
      courses: [
        {
          courseId: 'c-2',
          courseName: 'Completed Course',
          coverImage: null,
          totalLessons: 1,
          completedLessons: 1,
          progress: 100,
          completedQuizzes: 0,
          averageGrade: null,
        },
      ],
    });
    http.expectOne('/api/v1/students/me/quiz-results').flush([]);
    http.expectOne('/api/v1/students/me/homework-submissions').flush([]);

    fixture.detectChanges();
    expect(component.error()).toBeNull();
    expect(component.overallProgress()).toBe(100);
    expect(component.courseProgress()[0].status).toBe('Completed');
  });
});
