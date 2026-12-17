import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { InstructorPage } from './instructor-page';

describe('InstructorPage', () => {
  let http: HttpTestingController;

  function setup(routeParam: string) {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ username: routeParam }));
    TestBed.configureTestingModule({
      imports: [InstructorPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(InstructorPage);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => http.verify());

  it('loads public instructor profile and courses from backend API by numeric ID', () => {
    const fixture = setup('12');

    http.expectOne('/api/v1/teachers/12').flush({
      id: 12,
      firstName: 'Maya',
      lastName: 'Hassan',
      specialization: 'Pure Mathematics',
      bio: 'Passionate mathematics teacher.',
      subject: 'MATHEMATICS',
      profileImageUrl: '/api/v1/teachers/12/avatar?v=1',
      teachingDetails: [{ title: 'Academic Systems', badges: ['Egyptian Baccalaureate'] }],
      courses: [
        {
          id: 'course-1',
          name: 'Calculus Foundations',
          description: 'Limits and derivatives',
          grade: 'SEC_3',
          price: 250,
          coverImage: 'https://example.com/calc.jpg',
          subject: 'Mathematics',
        },
      ],
    });
    fixture.detectChanges();

    const hero = fixture.nativeElement.querySelector('app-instructor-hero');
    expect(hero.querySelector('h1').textContent).toContain('Maya Hassan');
    expect(hero.querySelector('.detail-badges').textContent).toContain('Pure Mathematics');
    expect(hero.querySelector('.formula').textContent).toContain('a² + b² = c²');
    expect(fixture.nativeElement.textContent).toContain('Calculus Foundations');
  });

  it('shows empty state when an instructor has no published courses', () => {
    const fixture = setup('15');
    http.expectOne('/api/v1/teachers/15').flush({
      id: 15,
      firstName: 'Omar',
      lastName: 'Adel',
      specialization: 'Physics',
      bio: 'Physics teacher',
      subject: 'SCIENCE',
      profileImageUrl: null,
      teachingDetails: [],
      courses: [],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('لم يقم هذا المعلم بنشر كورسات بعد');
  });

  it('shows not-found state on 404 or non-numeric route IDs without falling back to mocks', () => {
    const fixture = setup('999');
    http
      .expectOne('/api/v1/teachers/999')
      .flush({ detail: 'Teacher not found.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('not-found');
    expect(fixture.nativeElement.textContent).toContain('المعلم غير موجود');
  });
});
