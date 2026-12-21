import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Route, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes as appRoutes } from '../../app.routes';
import { StudentLearningService } from '../../courses/api/student-learning.service';
import { AuthService, AuthUser } from '../services/auth.service';
import { DEV_ROUTES_ENABLED } from './dev-only.guard';

@Component({ standalone: true, template: 'stub' })
class StubPage {}

function stubRoutes(source: Routes): Routes {
  return source.map((route): Route => {
    const copy: Route = { ...route };
    if (copy.loadComponent) {
      delete copy.loadComponent;
      copy.component = StubPage;
    }
    if (copy.loadChildren) {
      delete copy.loadChildren;
      copy.component = StubPage;
    }
    if (copy.children) {
      copy.children = stubRoutes(copy.children);
    }
    if (copy.title) {
      delete copy.title;
    }
    return copy;
  });
}

const USERS: Record<'STUDENT' | 'TEACHER' | 'ADMIN', AuthUser> = {
  STUDENT: {
    id: 10,
    firstName: 'Sara',
    lastName: 'Student',
    phone: '01011111111',
    year: '3rd Secondary',
    role: 'STUDENT',
  },
  TEACHER: {
    id: 20,
    firstName: 'Tarek',
    lastName: 'Teacher',
    phone: '01022222222',
    year: '',
    role: 'TEACHER',
  },
  ADMIN: {
    id: 30,
    firstName: 'Amira',
    lastName: 'Admin',
    phone: '01033333333',
    year: '',
    role: 'ADMIN',
  },
};

describe('Route access matrix', () => {
  async function setup(
    user: AuthUser | null,
    options: { devEnabled?: boolean; enrolled?: boolean } = {},
  ) {
    const userSignal = signal<AuthUser | null>(user);
    await TestBed.configureTestingModule({
      imports: [StubPage],
      providers: [
        provideRouter(stubRoutes(appRoutes)),
        {
          provide: AuthService,
          useValue: {
            user: userSignal.asReadonly(),
            isLoggedIn: () => userSignal() !== null,
          },
        },
        {
          provide: StudentLearningService,
          useValue: {
            isEnrolled: () => of(options.enrolled ?? false),
          },
        },
        { provide: DEV_ROUTES_ENABLED, useValue: options.devEnabled ?? true },
      ],
    }).compileComponents();

    return {
      router: TestBed.inject(Router),
      harness: await RouterTestingHarness.create(),
    };
  }

  describe('public discovery routes', () => {
    for (const label of ['anonymous', 'STUDENT', 'TEACHER', 'ADMIN'] as const) {
      it(`allows ${label} to access /, /grade/SEC_3, and /course/c-1`, async () => {
        const user = label === 'anonymous' ? null : USERS[label];
        const { router, harness } = await setup(user);

        await harness.navigateByUrl('/');
        expect(router.url).toBe('/');

        await harness.navigateByUrl('/grade/SEC_3');
        expect(router.url).toBe('/grade/SEC_3');

        await harness.navigateByUrl('/course/c-1');
        expect(router.url).toBe('/course/c-1');
      });
    }
  });

  describe('student profile (/profile)', () => {
    it('redirects anonymous users to login with returnUrl', async () => {
      const { router, harness } = await setup(null);
      await harness.navigateByUrl('/profile');
      expect(router.url).toBe('/login?returnUrl=%2Fprofile');
    });

    it('allows STUDENT users', async () => {
      const { router, harness } = await setup(USERS.STUDENT);
      await harness.navigateByUrl('/profile');
      expect(router.url).toBe('/profile');
    });

    it('blocks TEACHER and ADMIN users', async () => {
      for (const role of ['TEACHER', 'ADMIN'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/profile');
        expect(router.url).toBe('/');
      }
    });
  });

  describe('instructor portal (/instructor-portal)', () => {
    it('redirects anonymous users to login with returnUrl', async () => {
      const { router, harness } = await setup(null);
      await harness.navigateByUrl('/instructor-portal/courses');
      expect(router.url).toBe('/login?returnUrl=%2Finstructor-portal%2Fcourses');
    });

    it('blocks STUDENT users', async () => {
      const { router, harness } = await setup(USERS.STUDENT);
      await harness.navigateByUrl('/instructor-portal/courses');
      expect(router.url).toBe('/');
    });

    it('allows TEACHER and ADMIN users', async () => {
      for (const role of ['TEACHER', 'ADMIN'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/instructor-portal/courses');
        expect(router.url).toBe('/instructor-portal/courses');
      }
    });
  });

  describe('quiz routes (/quiz/instructor and /quiz/student)', () => {
    it('restricts /quiz/instructor to TEACHER and ADMIN', async () => {
      {
        const { router, harness } = await setup(null);
        await harness.navigateByUrl('/quiz/instructor');
        expect(router.url).toBe('/login?returnUrl=%2Fquiz%2Finstructor');
      }
      {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS.STUDENT);
        await harness.navigateByUrl('/quiz/instructor');
        expect(router.url).toBe('/');
      }
      for (const role of ['TEACHER', 'ADMIN'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/quiz/instructor');
        expect(router.url).toBe('/quiz/instructor');
      }
    });

    it('restricts /quiz/student to STUDENT only', async () => {
      {
        const { router, harness } = await setup(null);
        await harness.navigateByUrl('/quiz/student');
        expect(router.url).toBe('/login?returnUrl=%2Fquiz%2Fstudent');
      }
      {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS.STUDENT);
        await harness.navigateByUrl('/quiz/student');
        expect(router.url).toBe('/quiz/student');
      }
      for (const role of ['TEACHER', 'ADMIN'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/quiz/student');
        expect(router.url).toBe('/');
      }
    });
  });

  describe('admin dashboard (/admin)', () => {
    it('restricts /admin to ADMIN only', async () => {
      {
        const { router, harness } = await setup(null);
        await harness.navigateByUrl('/admin');
        expect(router.url).toBe('/login?returnUrl=%2Fadmin');
      }
      for (const role of ['STUDENT', 'TEACHER'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/admin');
        expect(router.url).toBe('/');
      }
      {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS.ADMIN);
        await harness.navigateByUrl('/admin');
        expect(router.url).toBe('/admin');
      }
    });
  });

  describe('material route (/course/:courseID/lesson/:lessonId)', () => {
    it('redirects anonymous users to login with returnUrl', async () => {
      const { router, harness } = await setup(null);
      await harness.navigateByUrl('/course/c-1/lesson/l-1');
      expect(router.url).toBe('/login?returnUrl=%2Fcourse%2Fc-1%2Flesson%2Fl-1');
    });

    it('allows authenticated STUDENT, TEACHER, and ADMIN (with role-specific endpoints enforced by MaterialPage and backend)', async () => {
      for (const role of ['STUDENT', 'TEACHER', 'ADMIN'] as const) {
        TestBed.resetTestingModule();
        const { router, harness } = await setup(USERS[role]);
        await harness.navigateByUrl('/course/c-1/lesson/l-1');
        expect(router.url).toBe('/course/c-1/lesson/l-1');
      }
    });
  });

  describe('legacy lecture routes redirect cleanly to canonical API-backed routes', () => {
    it('redirects /course/:id/lecture/:lec to /course/:id', async () => {
      const { router, harness } = await setup(USERS.STUDENT);
      await harness.navigateByUrl('/course/c-1/lecture/lec-1');
      expect(router.url).toBe('/course/c-1');
    });

    it('redirects anonymous legacy lesson deep links through the guarded material route to login', async () => {
      const { router, harness } = await setup(null);
      await harness.navigateByUrl('/course/c-1/lecture/lec-1/lesson/l-1');
      expect(router.url).toBe('/login?returnUrl=%2Fcourse%2Fc-1%2Flesson%2Fl-1');
    });

    it('redirects authenticated legacy lesson deep links to /course/:id/lesson/:lessonId', async () => {
      const { router, harness } = await setup(USERS.STUDENT, { enrolled: true });
      await harness.navigateByUrl('/course/c-1/lecture/lec-1/lesson/l-1');
      expect(router.url).toBe('/course/c-1/lesson/l-1');
    });
  });

  describe('development-only E2E route (/tests/upload-flow)', () => {
    it('allows access in development/test mode', async () => {
      const { router, harness } = await setup(null, { devEnabled: true });
      await harness.navigateByUrl('/tests/upload-flow');
      expect(router.url).toBe('/tests/upload-flow');
    });

    it('redirects to / in production mode', async () => {
      const { router, harness } = await setup(null, { devEnabled: false });
      await harness.navigateByUrl('/tests/upload-flow');
      expect(router.url).toBe('/');
    });
  });
});
