import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CoursePage } from './course-page';

describe('CoursePage', () => {
  let component: CoursePage;
  let fixture: ComponentFixture<CoursePage>;
  let http: HttpTestingController;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({ courseID: 'course-1' }));
    await TestBed.configureTestingModule({
      imports: [CoursePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CoursePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('loads course details from the public catalogue API and preserves section/lesson ordering', () => {
    expect(component.status()).toBe('loading');

    http.expectOne('/api/v1/catalog/courses/course-1').flush({
      id: 'course-1',
      name: 'Physics Mastery',
      description: 'Complete physics course',
      grade: 'SEC_3',
      price: 450,
      coverImage: null,
      sections: [
        { id: 's-2', courseId: 'course-1', name: 'Electricity', position: 2 },
        { id: 's-1', courseId: 'course-1', name: 'Mechanics', position: 1 },
      ],
      lessons: [
        {
          id: 'l-2',
          name: 'Forces',
          description: '',
          type: 'TUTORIAL',
          sectionId: 's-1',
          sectionName: 'Mechanics',
          position: 2,
          materialId: null,
          courseId: 'course-1',
          objectKey: null,
          url: null,
          contentType: null,
          sizeBytes: null,
        },
        {
          id: 'l-1',
          name: 'Kinematics',
          description: 'Master velocity, acceleration, and motion graphs.',
          type: 'TUTORIAL',
          sectionId: 's-1',
          sectionName: 'Mechanics',
          position: 1,
          materialId: null,
          courseId: 'course-1',
          objectKey: 'courses/course-1/tutorials/kinematics.mp4',
          url: null,
          contentType: 'video/mp4',
          sizeBytes: 9437184,
        },
      ],
    });
    fixture.detectChanges();

    expect(component.status()).toBe('ready');
    expect(component.course()?.price).toBe(450);
    expect(component.sections().map((s) => s.name)).toEqual(['Mechanics', 'Electricity']);
    expect(component.sections()[0].lessons.map((l) => l.name)).toEqual(['Kinematics', 'Forces']);
    // Lesson description is shown in preview for unenrolled visitors, while video size is omitted
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Master velocity, acceleration, and motion graphs.');
    expect(text).not.toContain('9.0 MB');
  });

  it('distinguishes 404 not-found from 500 error and supports retry', () => {
    http
      .expectOne('/api/v1/catalog/courses/course-1')
      .flush({ detail: 'Server error' }, { status: 500, statusText: 'Server Error' });
    expect(component.status()).toBe('error');

    component.retry();
    http
      .expectOne('/api/v1/catalog/courses/course-1')
      .flush({ detail: 'Course not found' }, { status: 404, statusText: 'Not Found' });
    expect(component.status()).toBe('not-found');
  });
});
