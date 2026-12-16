import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StudentApiService } from './student-api.service';

describe('StudentApiService', () => {
  let service: StudentApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StudentApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads profile, dashboard, enrollments, and course progress', async () => {
    const profilePending = service.getProfile();
    const profileReq = http.expectOne('/api/v1/students/me');
    expect(profileReq.request.method).toBe('GET');
    profileReq.flush({ id: 1, firstName: 'Sara', lastName: 'Ali', phone: '01000000001', year: 'SEC_1' });
    expect((await profilePending).firstName).toBe('Sara');

    const dashboardPending = service.getDashboard();
    const dashboardReq = http.expectOne('/api/v1/students/me/dashboard');
    expect(dashboardReq.request.method).toBe('GET');
    dashboardReq.flush({ enrolledCourses: 0, overallProgress: 0, completedQuizzes: 0, courses: [] });
    await dashboardPending;

    const enrollmentsPending = service.listEnrollments();
    const enrollmentsReq = http.expectOne('/api/v1/enrollments/me');
    expect(enrollmentsReq.request.method).toBe('GET');
    enrollmentsReq.flush([]);
    await enrollmentsPending;

    const progressPending = service.getCourseProgress('c1');
    const progressReq = http.expectOne('/api/v1/courses/c1/progress');
    expect(progressReq.request.method).toBe('GET');
    progressReq.flush({
      courseId: 'c1',
      totalLessons: 2,
      completedLessons: 1,
      percentage: 50,
      completedLessonIds: ['l1'],
    });
    expect((await progressPending).percentage).toBe(50);
  });

  it('marks lessons complete and redeems access codes', async () => {
    const completePending = service.completeLesson('l1');
    const completeReq = http.expectOne('/api/v1/lessons/l1/complete');
    expect(completeReq.request.method).toBe('PUT');
    completeReq.flush(null);
    await completePending;

    const redeemPending = service.redeemAccessCode('c1', 'MATH-2026');
    const redeemReq = http.expectOne('/api/v1/access-codes/redeem');
    expect(redeemReq.request.method).toBe('POST');
    expect(redeemReq.request.body).toEqual({ code: 'MATH-2026', courseId: 'c1' });
    redeemReq.flush({ id: 1, courseId: 'c1', courseName: 'Math' });
    expect((await redeemPending).courseId).toBe('c1');
  });
  it('updates the signed-in student profile', async () => {
    const pending = service.updateProfile({
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01000000009',
      year: 'SEC_2',
    });
    const req = http.expectOne('/api/v1/students/me');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01000000009',
      year: 'SEC_2',
    });
    req.flush({ id: 1, firstName: 'Sara', lastName: 'Ali', phone: '01000000009', year: 'SEC_2' });
    expect((await pending).year).toBe('SEC_2');
  });

});
