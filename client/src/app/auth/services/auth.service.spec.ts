import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService cookie session', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('sends and verifies teacher signup OTP against the invitation token', async () => {
    const sending = auth.sendOtp('01012345678', 'SIGNUP', 'invite-token');
    const sendRequest = http.expectOne('/api/auth/otp/send');
    expect(sendRequest.request.body).toEqual({ phone: '01012345678', purpose: 'SIGNUP', inviteToken: 'invite-token' });
    sendRequest.flush({ message: 'sent', expiresInSeconds: 600, resendAfterSeconds: 60 });
    await sending;

    const verifying = auth.verifyOtp('01012345678', '123456', 'SIGNUP', 'invite-token');
    const verifyRequest = http.expectOne('/api/auth/otp/verify');
    expect(verifyRequest.request.body).toEqual({ phone: '01012345678', code: '123456', purpose: 'SIGNUP', inviteToken: 'invite-token' });
    verifyRequest.flush({ verificationToken: 'single-use-ticket', message: 'verified' });
    await expect(verifying).resolves.toEqual({ verificationToken: 'single-use-ticket', message: 'verified' });
  });

  it('submits teacher registration with the OTP verification ticket', async () => {
    const completing = auth.completeTeacherInvite('invite-token', {
      firstName: 'Mona', lastName: 'Ali', phone: '01012345678', password: 'StrongPass123',
      subject: 'MATHEMATICS', verificationToken: 'single-use-ticket',
    });
    const request = http.expectOne('/api/v1/teachers/invites/invite-token/complete');
    expect(request.request.body.verificationToken).toBe('single-use-ticket');
    request.flush({ valid: false });
    await completing;
  });

  it('stores the profile returned by login without expecting a body token', async () => {
    const login = auth.login('01012345678', 'secret');
    const request = http.expectOne('/api/auth/login');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      phone: '01012345678',
      password: 'secret',
    });

    request.flush({
      id: 42,
      firstName: 'Ahmed',
      lastName: 'Farouk',
      phone: '01012345678',
      year: 'SEC_3',
      role: 'STUDENT',
    });
    await login;

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.user()).toEqual({
      id: 42,
      firstName: 'Ahmed',
      lastName: 'Farouk',
      phone: '01012345678',
      year: 'الثالث الثانوي',
      role: 'STUDENT',
    });
    expect(localStorage.getItem('e-learning.token')).toBeNull();
  });

  it('restores the session from /me and removes legacy browser-stored credentials', async () => {
    localStorage.setItem('e-learning.session', '{"firstName":"stale"}');
    localStorage.setItem('e-learning.token', 'legacy-token');

    const restore = auth.restoreSession();
    const request = http.expectOne('/api/auth/me');

    expect(request.request.method).toBe('GET');
    request.flush({
      id: 7,
      firstName: 'Mona',
      lastName: 'Ali',
      phone: '01011111111',
      year: null,
      role: 'TEACHER',
    });
    await restore;

    expect(auth.user()).toEqual({
      id: 7,
      firstName: 'Mona',
      lastName: 'Ali',
      phone: '01011111111',
      year: '',
      role: 'TEACHER',
    });
    expect(localStorage.getItem('e-learning.session')).toBeNull();
    expect(localStorage.getItem('e-learning.token')).toBeNull();
  });

  it('treats an unauthorized /me response as an anonymous session', async () => {
    const restore = auth.restoreSession();
    http.expectOne('/api/auth/me').flush(
      {},
      { status: 401, statusText: 'Unauthorized' },
    );
    await restore;

    expect(auth.user()).toBeNull();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('clears local state and calls the backend logout endpoint', async () => {
    const login = auth.login('01012345678', 'secret');
    http.expectOne('/api/auth/login').flush({
      id: 42,
      firstName: 'Ahmed',
      lastName: 'Farouk',
      phone: '01012345678',
      year: null,
      role: 'STUDENT',
    });
    await login;

    const logout = auth.logout();
    expect(auth.isLoggedIn()).toBe(false);
    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    request.flush(null);
    await logout;

    expect(auth.user()).toBeNull();
  });
});
