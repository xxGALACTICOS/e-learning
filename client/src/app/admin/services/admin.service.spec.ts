import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AdminService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function flushInitialRequests() {
    http.expectOne('/api/v1/admin/stats').flush({ totalStudents: 2, totalTeachers: 1, totalCourses: 3, pendingTeachers: 1 });
    http.expectOne('/api/v1/admin/students').flush([
      { id: 10, firstName: 'Student', lastName: 'One', phone: '01000000000', year: 'SEC_1' },
    ]);
    http.expectOne('/api/v1/admin/teachers').flush([
      { teacherId: 20, userId: 30, firstName: 'Teacher', lastName: 'One', phone: '01000000001', specialization: 'MATHEMATICS', bio: null, status: 'APPROVED', registeredAt: null },
    ]);
    http.expectOne(request => request.url === '/api/v1/courses' && request.params.get('size') === '100').flush({
      content: [{ id: 'course-1', name: 'Algebra', description: 'Basics', grade: 'SEC_1', price: 100, coverImage: null, createdAt: null }],
      totalElements: 1, totalPages: 1, number: 0, size: 100,
    });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(request => request.url === '/api/v1/access-codes' && request.params.get('courseId') === 'course-1').flush([]);
    await Promise.resolve();
  }

  it('loads dashboard stats and real admin directory data', async () => {
    await flushInitialRequests();
    expect(service.stats()?.totalStudents).toBe(2);
    expect(service.students()[0].id).toBe(10);
    expect(service.teachers()[0].id).toBe(20);
    expect(service.courses()[0].name).toBe('Algebra');
    expect(service.batches()).toEqual([]);
  });

  it('creates a teacher invitation and returns the shareable signup URL', async () => {
    await flushInitialRequests();
    const request = service.createTeacherInvite({ firstName: 'New', subject: 'ENGLISH' });
    const inviteRequest = http.expectOne('/api/v1/admin/teachers/invites');
    expect(inviteRequest.request.body.frontendBaseUrl).toBe(window.location.origin);
    inviteRequest.flush({
      inviteId: 'invite-1', token: 'opaque-token',
      signupUrl: 'http://localhost:4200/signup?token=opaque-token',
      expiresAt: '2026-12-20T12:00:00',
    });
    const invite = await request;
    expect(invite.inviteId).toBe('invite-1');
    expect(invite.signupUrl).toBe('http://localhost:4200/signup?token=opaque-token');
  });
});
