import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

vi.mock('swiper/element/bundle', () => ({ register: vi.fn() }));

import { InstructorSection } from './instructor-section';

describe('InstructorSection', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorSection],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('renders approved teachers from the API in the carousel and links to their profile page', () => {
    const fixture = TestBed.createComponent(InstructorSection);
    fixture.detectChanges();

    http.expectOne('/api/v1/teachers').flush([
      {
        id: 7,
        firstName: 'Amr',
        lastName: 'Ashraf',
        specialization: 'ARABIC',
        bio: 'Senior Arabic educator.',
        subject: 'ARABIC',
        profileImageUrl: null,
        publishedCourseCount: 3,
      },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Amr Ashraf');
    expect(text).toContain('اللغة العربية');
    const link = fixture.nativeElement.querySelector('a') as HTMLAnchorElement | null;
    expect(link?.getAttribute('href')).toBe('/instructor/7');
  });
});
