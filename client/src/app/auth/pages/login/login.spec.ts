import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService, AuthUser } from '../../services/auth.service';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authUser: AuthUser | null;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    authUser = null;
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login: vi.fn(async () => undefined), user: () => authUser } },
      ],
    }).compileComponents();
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    component.form.setValue({ phone: '01099990000', password: 'test-password' });
    await fixture.whenStable();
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
});
