import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService, AuthUser } from '../services/auth.service';
import { roleGuard } from './role.guard';

@Component({ standalone: true, template: 'page' })
class TestPage {}

describe('roleGuard', () => {
  const routes: Routes = [
    { path: 'home', component: TestPage },
    { path: 'login', component: TestPage },
    {
      path: 'admin',
      component: TestPage,
      canActivate: [roleGuard],
      data: { roles: ['ADMIN'] },
    },
    {
      path: 'instructor',
      component: TestPage,
      canActivate: [roleGuard],
      data: { roles: ['TEACHER'] },
    },
  ];

  async function configure(user: AuthUser | null) {
    TestBed.resetTestingModule();
    const userSignal = signal<AuthUser | null>(user);
    await TestBed.configureTestingModule({
      imports: [TestPage],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    }).compileComponents();
  }

  it('redirects anonymous users to login and preserves the requested URL', async () => {
    await configure(null);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin');

    expect(TestBed.inject(Router).url).toContain('/login');
    expect(TestBed.inject(Router).url).toContain('returnUrl');
  });

  it('rejects authenticated users with the wrong role', async () => {
    await configure({
      id: 4,
      firstName: 'Student',
      lastName: 'User',
      phone: '01012345678',
      year: '',
      role: 'STUDENT',
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin');

    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('allows users whose role matches the route requirement', async () => {
    await configure({
      id: 5,
      firstName: 'Teacher',
      lastName: 'User',
      phone: '01012345678',
      year: '',
      role: 'TEACHER',
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/instructor');

    expect(TestBed.inject(Router).url).toBe('/instructor');
  });
});
