import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { InstructorPage } from './instructor-page';

describe('InstructorPage', () => {
  let component: InstructorPage;
  let fixture: ComponentFixture<InstructorPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ username: 'dr-maya-hassan' }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InstructorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/public/instructors/dr-maya-hassan').flush({
      instructor: {
        id: 1,
        username: 'dr-maya-hassan',
        firstName: 'Maya',
        lastName: 'Hassan',
        name: 'Dr. Maya Hassan',
        image: '/images/maya.png',
        bio: 'Mathematics teacher',
        subject: 'MATHEMATICS',
        specialization: 'Mathematics',
        status: 'APPROVED',
        courseCount: 0,
      },
      courses: [],
    });
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the instructor name and compact details in the hero', () => {
    const hero = fixture.nativeElement.querySelector('app-instructor-hero');

    expect(hero.querySelector('h1').textContent).toContain('Dr. Maya Hassan');
    expect(hero.querySelector('.detail-badges').textContent).toContain('Egyptian Baccalaureate');
  });

  it('should theme the hero from the instructor subject', () => {
    const hero = fixture.nativeElement.querySelector('app-instructor-hero');

    expect(hero.querySelector('.formula').textContent).toContain('a² + b² = c²');
    expect(hero.querySelector('.symbol-icon')).toBeNull();
  });
});
