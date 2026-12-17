import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { PortalSidebar } from './portal-sidebar';
import { vi } from 'vitest';

describe('PortalSidebar', () => {
  let fixture: ComponentFixture<PortalSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalSidebar],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PortalSidebar);
    fixture.componentRef.setInput('tabs', []);
    fixture.detectChanges();
  });

  it('logs out and navigates to the home page', async () => {
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const signupPromise = auth.signup(
      {
        firstName: 'Maya',
        lastName: 'Hassan',
        phone: '01000000000',
        year: '3rd Secondary',
        password: 'password',
      },
      'test-verification-token',
    );

    http.expectOne('/api/auth/register').flush({
      id: 1,
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01000000000',
      year: 'SEC_3',
      role: 'STUDENT',
    });
    await signupPromise;

    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('تسجيل الخروج');
    button?.click();
    http.expectOne('/api/auth/logout').flush(null);
    await fixture.whenStable();

    expect(auth.isLoggedIn()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });
});
