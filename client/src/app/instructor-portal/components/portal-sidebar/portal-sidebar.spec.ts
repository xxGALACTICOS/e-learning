import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { PortalSidebar } from './portal-sidebar';
import { vi } from 'vitest';

describe('PortalSidebar', () => {
  let fixture: ComponentFixture<PortalSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalSidebar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PortalSidebar);
    fixture.componentRef.setInput('tabs', []);
    fixture.detectChanges();
  });

  it('logs out and navigates to the home page', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    auth.signup({
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '5550100',
      year: '3rd Secondary',
      password: 'password',
    });

    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('Log out');
    button?.click();

    expect(auth.isLoggedIn()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });
});
