import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthUser } from '../../auth/services/auth.service';
import { StudentLearningService } from './student-learning.service';

describe('StudentLearningService', () => {
  let service: StudentLearningService;
  let http: HttpTestingController;
  let userSignal: ReturnType<typeof signal<AuthUser | null>>;

  beforeEach(() => {
    userSignal = signal<AuthUser | null>({
      id: 1,
      firstName: 'Sara',
      lastName: 'Student',
      phone: '01011111111',
      year: '3rd Secondary',
      role: 'STUDENT',
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    });
    service = TestBed.inject(StudentLearningService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('redeems an access code through the backend and immediately refreshes enrollments', () => {
    let redeemedId: number | undefined;
    service.redeem('course-1', ' ABCD-1234-EFGH ').subscribe((result) => {
      redeemedId = result.id;
    });

    const redeemReq = http.expectOne('/api/v1/access-codes/redeem');
    expect(redeemReq.request.method).toBe('POST');
    expect(redeemReq.request.body).toEqual({ courseId: 'course-1', code: 'ABCD-1234-EFGH' });
    redeemReq.flush({
      id: 77,
      courseId: 'course-1',
      courseName: 'Physics',
      coverImage: null,
      grade: 'SEC_3',
      enrolledAt: '2026-12-17T10:00:00',
    });

    const refreshReq = http.expectOne('/api/v1/enrollments/me');
    expect(refreshReq.request.method).toBe('GET');
    refreshReq.flush([
      {
        id: 77,
        courseId: 'course-1',
        courseName: 'Physics',
        coverImage: null,
        grade: 'SEC_3',
        enrolledAt: '2026-12-17T10:00:00',
      },
    ]);

    expect(redeemedId).toBe(77);
    expect(service.enrollments().map((e) => e.courseId)).toEqual(['course-1']);
    expect(service.activityVersion()).toBe(1);
  });

  it('clears enrollment state when the user logs out', () => {
    service.getMyEnrollments().subscribe();
    http.expectOne('/api/v1/enrollments/me').flush([{ id: 1, courseId: 'course-1' }]);
    expect(service.enrollments().length).toBe(1);

    userSignal.set(null);
    TestBed.flushEffects();
    expect(service.enrollments()).toEqual([]);
  });
});
