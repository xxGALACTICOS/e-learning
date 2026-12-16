import { TestBed } from '@angular/core/testing';
import { convertToParamMap, Router, UrlTree, provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../services/auth.service';
import { StudentApiService } from '../../profile/services/student-api.service';
import { adminGuard, authGuard, enrolledStudentGuard, instructorGuard, verifiedStudentGuard } from './role.guard';

let currentSession: AuthUser | null = null;
let enrolledCourseIds: string[] = [];

function runGuard(
  guard: typeof authGuard,
  session: AuthUser | null,
  url = '/instructor-portal',
): Promise<boolean | UrlTree> {
  currentSession = session;
  return TestBed.runInInjectionContext(() =>
    guard({} as never, { url } as never) as Promise<boolean | UrlTree>,
  );
}

const student: AuthUser = {
  id: 1,
  firstName: 'Sara',
  lastName: 'Ali',
  phone: '01000000001',
  year: '3rd Secondary',
  role: 'STUDENT',
};
const teacher: AuthUser = { ...student, id: 2, year: '', role: 'TEACHER' };
const admin: AuthUser = { ...student, id: 3, year: '', role: 'ADMIN' };

describe('role guards', () => {
  beforeEach(() => {
    const authStub = {
      verifySession: async () => currentSession,
      homeFor: (role: AuthUser['role'] | null) =>
        role === 'ADMIN' ? '/admin' : role === 'TEACHER' ? '/instructor-portal' : '/',
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authStub },
        {
          provide: StudentApiService,
          useValue: {
            listEnrollments: async () =>
              enrolledCourseIds.map((courseId, index) => ({
                id: index + 1,
                courseId,
                courseName: courseId,
                coverImage: null,
                grade: 'SEC_3',
                enrolledAt: '',
              })),
          },
        },
      ],
    });
  });

  it('redirects guests to login with a returnUrl', async () => {
    const result = await runGuard(instructorGuard, null, '/instructor-portal/courses');
    expect(result instanceof UrlTree).toBe(true);
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Finstructor-portal%2Fcourses',
    );
  });

  it('allows matching roles and sends mismatches to their role home', async () => {
    expect(await runGuard(instructorGuard, teacher)).toBe(true);
    expect(await runGuard(adminGuard, admin)).toBe(true);
    expect(await runGuard(verifiedStudentGuard, student)).toBe(true);
    expect(await runGuard(authGuard, student)).toBe(true);

    const wrong = await runGuard(instructorGuard, student);
    expect(wrong instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(wrong as UrlTree)).toBe('/');
  });

  it('requires course enrollment for student material routes', async () => {
    const lessonRoute = {
      paramMap: convertToParamMap({ courseID: 'course-1', lesson_id: 'lesson-1' }),
      queryParamMap: convertToParamMap({}),
    } as never;

    currentSession = null;
    enrolledCourseIds = [];
    const guest = await TestBed.runInInjectionContext(() =>
      enrolledStudentGuard(lessonRoute, { url: '/course/course-1/lesson/lesson-1' } as never),
    );
    expect(guest instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(guest as UrlTree)).toBe(
      '/login?returnUrl=%2Fcourse%2Fcourse-1%2Flesson%2Flesson-1',
    );

    currentSession = student;
    const locked = await TestBed.runInInjectionContext(() =>
      enrolledStudentGuard(lessonRoute, { url: '/course/course-1/lesson/lesson-1' } as never),
    );
    expect(locked instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(locked as UrlTree)).toBe(
      '/course/course-1?unlock=1',
    );

    enrolledCourseIds = ['course-1'];
    const allowed = await TestBed.runInInjectionContext(() =>
      enrolledStudentGuard(lessonRoute, { url: '/course/course-1/lesson/lesson-1' } as never),
    );
    expect(allowed).toBe(true);

    const quizRoute = {
      paramMap: convertToParamMap({}),
      queryParamMap: convertToParamMap({ courseId: 'course-2', lessonId: 'quiz-1' }),
    } as never;
    enrolledCourseIds = ['course-1'];
    const quizLocked = await TestBed.runInInjectionContext(() =>
      enrolledStudentGuard(quizRoute, { url: '/quiz/student?courseId=course-2&lessonId=quiz-1' } as never),
    );
    expect(TestBed.inject(Router).serializeUrl(quizLocked as UrlTree)).toBe(
      '/course/course-2?unlock=1',
    );

    currentSession = teacher;
    const teacherRoute = await TestBed.runInInjectionContext(() =>
      enrolledStudentGuard(lessonRoute, { url: '/course/course-1/lesson/lesson-1' } as never),
    );
    expect(TestBed.inject(Router).serializeUrl(teacherRoute as UrlTree)).toBe('/instructor-portal');
  });

  it('sends a teacher away from admin routes to the instructor portal', async () => {
    const result = await runGuard(adminGuard, teacher);
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/instructor-portal');
  });
});
