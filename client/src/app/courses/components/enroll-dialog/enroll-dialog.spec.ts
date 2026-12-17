import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthUser } from '../../../auth/services/auth.service';
import { EnrollDialog } from './enroll-dialog';

describe('EnrollDialog', () => {
  let http: HttpTestingController;

  function create() {
    const userSignal = signal<AuthUser | null>({
      id: 1,
      firstName: 'Sara',
      lastName: 'Student',
      phone: '01011111111',
      year: '3rd Secondary',
      role: 'STUDENT',
    });

    TestBed.configureTestingModule({
      imports: [EnrollDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EnrollDialog);
    fixture.componentInstance.courseId = 'course-1';
    fixture.componentInstance.courseName = 'Calculus';
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => http.verify());

  it('prevents duplicate submissions while in flight and emits enrolled on success', () => {
    const fixture = create();
    const dialog = fixture.componentInstance;
    const enrolledSpy = vi.fn();
    dialog.enrolled.subscribe(enrolledSpy);

    dialog.code = 'VALIDCODE123';
    dialog.submit();
    dialog.submit(); // Second click ignored while submitting

    const redeemReq = http.expectOne('/api/v1/access-codes/redeem');
    redeemReq.flush({ id: 5, courseId: 'course-1' });
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 5, courseId: 'course-1' }]);

    expect(enrolledSpy).toHaveBeenCalledTimes(1);
    expect(dialog.submitting()).toBe(false);
    expect(dialog.error()).toBe('');
  });

  it('displays ProblemDetail error messages for invalid, expired, and already-redeemed codes', () => {
    const fixture = create();
    const dialog = fixture.componentInstance;

    dialog.code = 'BADCODE';
    dialog.submit();
    http
      .expectOne('/api/v1/access-codes/redeem')
      .flush({ detail: 'Invalid access code.' }, { status: 404, statusText: 'Not Found' });
    expect(dialog.error()).toBe('Invalid access code.');

    dialog.code = 'EXPIREDCODE';
    dialog.submit();
    http
      .expectOne('/api/v1/access-codes/redeem')
      .flush({ detail: 'Access code has expired.' }, { status: 400, statusText: 'Bad Request' });
    expect(dialog.error()).toBe('Access code has expired.');

    dialog.code = 'USEDCODE';
    dialog.submit();
    http
      .expectOne('/api/v1/access-codes/redeem')
      .flush(
        { detail: 'Access code has already been redeemed.' },
        { status: 409, statusText: 'Conflict' },
      );
    expect(dialog.error()).toBe('Access code has already been redeemed.');
  });
});
