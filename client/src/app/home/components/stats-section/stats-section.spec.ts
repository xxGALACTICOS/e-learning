import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StatsSection } from './stats-section';

describe('StatsSection', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatsSection],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads real platform counts from /api/v1/catalog/stats without fake numbers', () => {
    const fixture = TestBed.createComponent(StatsSection);
    fixture.detectChanges();

    http.expectOne('/api/v1/catalog/stats').flush({
      enrolledStudents: 42,
      approvedTeachers: 5,
      publishedCourses: 12,
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.stats().map((s) => s.value)).toEqual([42, 5, 12]);
    expect(fixture.nativeElement.textContent).toContain('42');
    expect(fixture.nativeElement.textContent).toContain('معلم معتمد');
  });
});
