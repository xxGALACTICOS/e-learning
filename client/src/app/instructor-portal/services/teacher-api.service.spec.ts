import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TeacherApiService } from './teacher-api.service';

describe('TeacherApiService', () => {
  let service: TeacherApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TeacherApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the signed-in teacher profile', async () => {
    const pending = service.getMyProfile();
    const req = http.expectOne('/api/v1/teachers/me');
    expect(req.request.method).toBe('GET');
    req.flush({ id: 2, firstName: 'Maya', lastName: 'Hassan', phone: '01111111111', status: 'APPROVED' });
    expect((await pending).firstName).toBe('Maya');
  });

  it('registers a teacher and lets an admin create one', async () => {
    const registerPending = service.register({
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01111111111',
      password: 'password123',
      specialization: 'Mathematics',
    });
    const registerReq = http.expectOne('/api/v1/teachers/register');
    expect(registerReq.request.method).toBe('POST');
    registerReq.flush({ teacherId: 2, firstName: 'Maya', lastName: 'Hassan', phone: '01111111111', status: 'PENDING', message: 'Pending approval' });
    expect((await registerPending).status).toBe('PENDING');

    const createPending = service.createTeacher({
      firstName: 'Omar',
      lastName: 'Adel',
      phone: '01234567890',
      password: 'password123',
      confirmPassword: 'password123',
      subject: 'MATHEMATICS',
    });
    const createReq = http.expectOne('/api/v1/admin/teachers');
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body.subject).toBe('MATHEMATICS');
    createReq.flush({ teacherId: 3, firstName: 'Omar', lastName: 'Adel', phone: '01234567890', subject: 'MATHEMATICS', status: 'APPROVED', message: 'Created' });
    expect((await createPending).teacherId).toBe(3);
  });

  it('creates, validates and completes teacher invites', async () => {
    const createPending = service.createInvite({ firstName: 'Maya', subject: 'MATHEMATICS' });
    const createReq = http.expectOne('/api/v1/admin/teachers/invites');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({
      inviteId: 'invite-1',
      token: 'token-1',
      signupUrl: 'http://localhost:4200/signup?invite=token-1',
      expiresAt: '2026-12-19T12:00:00',
      firstName: 'Maya',
      lastName: null,
      phone: null,
      email: null,
      subject: 'MATHEMATICS',
    });
    expect((await createPending).token).toBe('token-1');

    const getPending = service.getInvite('token-1');
    const getReq = http.expectOne('/api/v1/teachers/invites/token-1');
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ valid: true, firstName: 'Maya', subject: 'MATHEMATICS' });
    expect((await getPending).valid).toBeTruthy();

    const completePending = service.completeInvite('token-1', {
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01111111111',
      email: 'maya@example.com',
      password: 'password123',
      subject: 'MATHEMATICS',
    });
    const completeReq = http.expectOne('/api/v1/teachers/invites/token-1/complete');
    expect(completeReq.request.method).toBe('POST');
    completeReq.flush({ valid: false, phone: '01111111111', subject: 'MATHEMATICS' });
    expect((await completePending).phone).toBe('01111111111');
  });
  it('updates the signed-in teacher profile', async () => {
    const pending = service.updateMyProfile({
      firstName: 'Maya',
      lastName: 'Updated',
      subject: 'SCIENCE',
      bio: 'New bio',
      image: 'https://example.com/maya.jpg',
    });
    const req = http.expectOne('/api/v1/teachers/me');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.subject).toBe('SCIENCE');
    req.flush({
      id: 2,
      firstName: 'Maya',
      lastName: 'Updated',
      phone: '01111111111',
      email: null,
      specialization: 'SCIENCE',
      bio: 'New bio',
      status: 'APPROVED',
      subject: 'SCIENCE',
      image: 'https://example.com/maya.jpg',
    });
    const updated = await pending;
    expect(updated.lastName).toBe('Updated');
    expect(updated.image).toBe('https://example.com/maya.jpg');
  });

});
