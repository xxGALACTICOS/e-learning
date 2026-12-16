import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../services/auth.service';
import { adminGuard, authGuard, instructorGuard, verifiedStudentGuard } from './role.guard';

let currentSession: AuthUser | null = null;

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
      providers: [provideRouter([]), { provide: AuthService, useValue: authStub }],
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

  it('sends a teacher away from admin routes to the instructor portal', async () => {
    const result = await runGuard(adminGuard, teacher);
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/instructor-portal');
  });
});
