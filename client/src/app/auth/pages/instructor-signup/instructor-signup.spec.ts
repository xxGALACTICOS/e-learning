import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { InstructorSignup } from './instructor-signup';

const VALID_TOKEN = '0123456789abcdef0123456789abcdef';

function setup(token: string) {
  TestBed.configureTestingModule({
    imports: [InstructorSignup],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: { get: () => token } } },
      },
    ],
  });
  const fixture = TestBed.createComponent(InstructorSignup);
  fixture.detectChanges();
  return {
    fixture,
    component: fixture.componentInstance,
    http: TestBed.inject(HttpTestingController),
  };
}

describe('InstructorSignup', () => {
  let fixture: ComponentFixture<InstructorSignup>;
  let http: HttpTestingController;

  afterEach(() => http?.verify());

  it('shows an invalid-link state for malformed tokens', () => {
    const ctx = setup('bad');
    fixture = ctx.fixture;
    http = ctx.http;

    expect(ctx.component.linkValid).toBeFalsy();
    expect(fixture.nativeElement.textContent).toContain('Invalid invitation link');
  });

  it('validates the invite and completes registration with the public invite endpoint', async () => {
    const ctx = setup(VALID_TOKEN);
    fixture = ctx.fixture;
    http = ctx.http;
    const component = ctx.component;

    const validateReq = http.expectOne(`/api/v1/teachers/invites/${VALID_TOKEN}`);
    expect(validateReq.request.method).toBe('GET');
    validateReq.flush({
      valid: true,
      expiresAt: '2026-12-19T12:00:00',
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01111111111',
      email: 'maya@example.com',
      subject: 'MATHEMATICS',
    });
    await fixture.whenStable();

    expect(component.form.controls.firstName.value).toBe('Maya');
    expect(component.form.controls.subject.value).toBe('MATHEMATICS');

    component.form.patchValue({
      bio: 'Math tutor',
      password: 'password123',
      confirmPassword: 'password123',
    });

    const pending = component.onSubmit();
    const completeReq = http.expectOne(
      `/api/v1/teachers/invites/${VALID_TOKEN}/complete`,
    );
    expect(completeReq.request.method).toBe('POST');
    expect(completeReq.request.body).toMatchObject({
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01111111111',
      email: 'maya@example.com',
      subject: 'MATHEMATICS',
      specialization: 'Mathematics',
      bio: 'Math tutor',
      password: 'password123',
    });
    completeReq.flush({
      valid: false,
      expiresAt: '2026-12-19T12:00:00',
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01111111111',
      email: 'maya@example.com',
      subject: 'MATHEMATICS',
    });
    await pending;

    expect(component.submitted()?.message).toContain('account has been created');
  });
});
