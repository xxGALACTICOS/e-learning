import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../../auth/services/auth.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let userSignal = signal<AuthUser | null>(null);

  beforeEach(async () => {
    userSignal = signal<AuthUser | null>(null);
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('renders full-width sticky navbar with corex64 logo and Arabic links', () => {
    expect(component).toBeTruthy();
    const host = fixture.nativeElement as HTMLElement;
    const nav = host.querySelector('nav');
    const logo = host.querySelector('img[alt="corex64 Logo"]');

    expect(nav).toBeTruthy();
    expect(nav?.className).toContain('bg-white');
    expect(nav?.className).toContain('sticky');
    expect(logo).toBeTruthy();
    expect(host.textContent).toContain('المعلمون');
    expect(host.textContent).toContain('الكورسات');
    expect(host.textContent).toContain('تسجيل الدخول');
    expect(host.textContent).toContain('إنشاء حساب');
    expect(host.textContent).not.toContain('بوابة المعلم');
    expect(host.textContent).not.toContain('كورساتي');
    expect(host.textContent).not.toContain('درجاتي');
  });

  it('shows my courses and my grades links for authenticated students', () => {
    userSignal.set({
      id: 7,
      firstName: 'سلمى',
      lastName: 'نبيل',
      phone: '01099887766',
      year: 'الثالث الثانوي',
      role: 'STUDENT',
    });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('كورساتي');
    expect(host.textContent).toContain('درجاتي');
  });
});
