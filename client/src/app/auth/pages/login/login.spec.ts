import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { AuthService, AuthUser } from '../../services/auth.service';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authUser: AuthUser | null;
  let loginMock: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function setup(queryParams: Record<string, string> = {}) {
    authUser = null;
    loginMock = vi.fn(async () => undefined);
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } },
        },
        { provide: AuthService, useValue: { login: loginMock, user: () => authUser } },
      ],
    }).compileComponents();
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    component.form.setValue({ phone: '01099990000', password: 'test-password' });
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await setup();
  });

  it('should create', () => expect(component).toBeTruthy());
  it('redirects admins to the admin dashboard after login', async () => {
    authUser = { id: 1, firstName: 'Admin', lastName: 'User', phone: '01099990000', year: '', role: 'ADMIN' };
    await component.onSubmit();
    expect(navigateByUrl).toHaveBeenCalledWith('/admin');
  });
  it('redirects teachers to the instructor portal after login', async () => {
    authUser = { id: 2, firstName: 'Teacher', lastName: 'User', phone: '01099990001', year: '', role: 'TEACHER' };
    await component.onSubmit();
    expect(navigateByUrl).toHaveBeenCalledWith('/instructor-portal');
  });
  it('keeps students on the public home page after login', async () => {
    authUser = { id: 3, firstName: 'Student', lastName: 'User', phone: '01099990002', year: '', role: 'STUDENT' };
    await component.onSubmit();
    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });
  it('preserves a safe returnUrl after login', async () => {
    TestBed.resetTestingModule();
    await setup({ returnUrl: '/course/c-1/lesson/l-1' });
    authUser = { id: 3, firstName: 'Student', lastName: 'User', phone: '01099990002', year: '', role: 'STUDENT' };
    await component.onSubmit();
    expect(navigateByUrl).toHaveBeenCalledWith('/course/c-1/lesson/l-1');
  });
  it('ignores auth pages in returnUrl to prevent login redirect loops', async () => {
    TestBed.resetTestingModule();
    await setup({ returnUrl: '/login?returnUrl=%2Fprofile' });
    authUser = { id: 3, firstName: 'Student', lastName: 'User', phone: '01099990002', year: '', role: 'STUDENT' };
    await component.onSubmit();
    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });
  it('surfaces backend 403 reason such as unapproved teacher account', async () => {
    loginMock.mockRejectedValueOnce({
      status: 403,
      error: { detail: 'Your teacher account is pending admin approval or has been rejected.' },
    });
    await component.onSubmit();
    expect(component.error()).toBe('Your teacher account is pending admin approval or has been rejected.');
  });
});
