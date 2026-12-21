import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../../../auth/services/auth.service';
import { InstructorSettingsPage } from './instructor-settings-page';

const TEACHER_USER: AuthUser = {
  id: 10,
  firstName: 'Maya',
  lastName: 'Hassan',
  phone: '01012345678',
  year: '',
  role: 'TEACHER',
};

describe('InstructorSettingsPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    const userSignal = signal<AuthUser | null>(TEACHER_USER);
    await TestBed.configureTestingModule({
      imports: [InstructorSettingsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { user: userSignal.asReadonly() } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads persistent teacher profile, saves updates via PATCH, and uploads avatar via POST', () => {
    const fixture = TestBed.createComponent(InstructorSettingsPage);
    fixture.detectChanges();

    http.expectOne('/api/v1/teachers/me').flush({
      id: 4,
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01012345678',
      specialization: 'Algebra',
      bio: 'Initial bio',
      subject: 'MATHEMATICS',
      profileImageUrl: null,
      teachingDetails: [{ title: 'Teaching Languages', badges: ['Arabic'] }],
      status: 'APPROVED',
    });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.profileForm.controls.specialization.value).toBe('Algebra');
    expect(cmp.isSelected('Teaching Languages', 'Arabic')).toBe(true);

    cmp.profileForm.patchValue({
      specialization: 'Calculus & Algebra',
      bio: 'Updated bio saved to Postgres.',
      image: 'https://example.com/maya.png',
    });
    cmp.saveProfile();

    const patchReq = http.expectOne('/api/v1/teachers/me');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({
      specialization: 'Calculus & Algebra',
      bio: 'Updated bio saved to Postgres.',
      profileImageUrl: 'https://example.com/maya.png',
      teachingDetails: [{ title: 'Teaching Languages', badges: ['Arabic'] }],
    });
    patchReq.flush({
      id: 4,
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01012345678',
      specialization: 'Calculus & Algebra',
      bio: 'Updated bio saved to Postgres.',
      subject: 'MATHEMATICS',
      profileImageUrl: 'https://example.com/maya.png',
      teachingDetails: [{ title: 'Teaching Languages', badges: ['Arabic'] }],
      status: 'APPROVED',
    });
    fixture.detectChanges();

    expect(cmp.statusMessage()).toBe('تم حفظ ملفك الشخصي بنجاح.');

    // Avatar upload
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', { type: 'image/png' });
    cmp.onAvatarSelected({ target: { files: [file], value: 'avatar.png' } } as unknown as Event);

    const avatarReq = http.expectOne('/api/v1/teachers/me/avatar');
    expect(avatarReq.request.method).toBe('POST');
    expect(avatarReq.request.body instanceof FormData).toBe(true);
    avatarReq.flush({
      id: 4,
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01012345678',
      specialization: 'Calculus & Algebra',
      bio: 'Updated bio saved to Postgres.',
      subject: 'MATHEMATICS',
      profileImageUrl: '/api/v1/teachers/4/avatar?v=123',
      teachingDetails: [{ title: 'Teaching Languages', badges: ['Arabic'] }],
      status: 'APPROVED',
    });
    fixture.detectChanges();

    expect(cmp.profileForm.controls.image.value).toBe('/api/v1/teachers/4/avatar?v=123');
    expect(cmp.statusMessage()).toBe('تم رفع وحفظ الصورة الشخصية بنجاح.');
  });
});
