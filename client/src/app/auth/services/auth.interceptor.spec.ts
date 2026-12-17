import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, AuthUser } from './auth.service';
import { authInterceptor } from './auth.interceptor';

@Component({ standalone: true, template: 'page' })
class DummyPage {}

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let clearSession: ReturnType<typeof vi.fn>;
  let userSignal: ReturnType<typeof signal<AuthUser | null>>;

  function configure(currentUser: AuthUser | null = null) {
    userSignal = signal<AuthUser | null>(currentUser);
    clearSession = vi.fn(() => userSignal.set(null));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: DummyPage },
          { path: 'login', component: DummyPage },
          { path: 'profile', component: DummyPage },
          { path: 'course/:id', component: DummyPage },
        ]),
        {
          provide: AuthService,
          useValue: {
            user: userSignal.asReadonly(),
            isLoggedIn: () => userSignal() !== null,
            clearSession,
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  }

  afterEach(() => http.verify());

  it('sends API requests with cookies and never creates a bearer header', () => {
    configure();
    let completed = false;
    TestBed.inject(HttpClient).get('/api/auth/me').subscribe(() => (completed = true));

    const request = http.expectOne('/api/auth/me');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
    expect(completed).toBe(true);
  });

  it('clears an expired session on 401 and redirects from protected routes with returnUrl', async () => {
    configure({
      id: 1,
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01012345678',
      year: '3rd Secondary',
      role: 'STUDENT',
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/profile');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    let errored = false;
    TestBed.inject(HttpClient).get('/api/v1/students/me').subscribe({
      error: () => (errored = true),
    });

    http.expectOne('/api/v1/students/me').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(errored).toBe(true);
    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/profile' },
    });
  });

  it('clears session without redirecting when a 401 occurs on a public route', async () => {
    configure({
      id: 1,
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01012345678',
      year: '3rd Secondary',
      role: 'STUDENT',
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/course/c-1');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    TestBed.inject(HttpClient).get('/api/v1/enrollments/me').subscribe({ error: () => undefined });
    http.expectOne('/api/v1/enrollments/me').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('does not redirect on 401 from /api/auth/login', async () => {
    configure({
      id: 1,
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01012345678',
      year: '3rd Secondary',
      role: 'STUDENT',
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/profile');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    TestBed.inject(HttpClient).post('/api/auth/login', {}).subscribe({ error: () => undefined });
    http.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(clearSession).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
