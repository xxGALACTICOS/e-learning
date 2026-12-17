import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { CourseApiService } from './course-api.service';

describe('CourseApiService', () => {
  let service: CourseApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CourseApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests the paginated course collection with backend query parameters', () => {
    let result: unknown;
    service.listCourses({ grade: 'SEC_3', page: 1, size: 25 }).subscribe((value) => (result = value));

    const request = http.expectOne((req) =>
      req.url === '/api/v1/courses' &&
      req.params.get('grade') === 'SEC_3' &&
      req.params.get('page') === '1' &&
      req.params.get('size') === '25',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ content: [], totalElements: 0, totalPages: 0, number: 1, size: 25, first: false, last: true, empty: true });
    expect(result).toBeTruthy();
  });

  it('requests public course detail from the catalog instead of the teacher authoring endpoint', () => {
    let result: unknown;
    service.getPublicCourse('course/1').subscribe((value) => (result = value));

    const request = http.expectOne('/api/v1/catalog/courses/course%2F1');
    expect(request.request.method).toBe('GET');
    request.flush({
      id: 'course-1',
      name: 'Algebra',
      description: 'Foundations',
      grade: 'SEC_3',
      price: 100,
      coverImage: null,
      subject: 'Mathematics',
      lessons: [],
    });
    expect(result).toBeTruthy();
  });

  it('creates a lesson using the production course-scoped endpoint', () => {
    let created: unknown;
    service.createLesson('course/1', {
      name: 'Introduction',
      description: 'Intro',
      type: 'TUTORIAL',
      sectionId: 'section-week-1',
      position: 1,
      youtubeUrl: 'https://youtu.be/abcdefghijk',
    }).subscribe((value) => (created = value));

    const request = http.expectOne('/api/v1/courses/course%2F1/lessons');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.type).toBe('TUTORIAL');
    request.flush({ id: 'lesson-1' });
    expect(created).toBeTruthy();
  });


  it('creates a quiz and its lesson through the dedicated quiz endpoint', () => {
    service.createQuiz('course-1', {
      name: 'Algebra quiz',
      description: 'Check understanding',
      sectionId: 'section-week-1',
      position: 2,
      questions: [{ question: 'What is 2 + 2?', choices: ['3', '4'], correctAnswer: '4' }],
    }).subscribe();

    const request = http.expectOne('/api/v1/courses/course-1/quizzes');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.sectionId).toBe('section-week-1');
    expect(request.request.body.position).toBe(2);
    expect(request.request.body.questions[0].correctAnswer).toBe('4');
    request.flush({ id: 'quiz-1', lessonId: 'lesson-1', courseId: 'course-1', name: 'Algebra quiz', questions: [] });
  });

  it('creates a presigned upload intent with an idempotency key', () => {
    service.createUploadIntent({
      fileName: 'notes.pdf', contentType: 'application/pdf', sizeBytes: 1024,
      courseId: 'course-1', type: 'ATTACHMENT', lessonName: 'Notes',
      lessonDescription: 'Week one notes', sectionId: 'section-week-1', position: 1,
    }, 'upload-key-1').subscribe();

    const request = http.expectOne('/api/v1/uploads');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBe('upload-key-1');
    expect(request.request.body.sectionId).toBe('section-week-1');
    request.flush({ presignedUrl: 'https://s3.example/upload', objectKey: 'course/file.pdf', method: 'PUT', expiresInSeconds: 900, requiredHeaders: { 'Content-Type': 'application/pdf' }, replayed: false });
  });

  it('uses the enrollment-protected watch endpoint rather than exposing object keys', () => {
    service.getLessonWatchUrl('course-1', 'lesson-1').subscribe();

    const request = http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/watch');
    expect(request.request.method).toBe('GET');
    request.flush({
      lessonId: 'lesson-1',
      materialId: 'material-1',
      objectKey: 'private/path.mp4',
      url: 'https://signed.example/watch',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      expiresInSeconds: 900,
    });
  });
});
