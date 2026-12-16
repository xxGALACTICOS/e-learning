import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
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

  it('loads the instructor courses from /api/v1/courses/mine', async () => {
    const pending = service.listMyCourses();
    const req = http.expectOne('/api/v1/courses/mine');
    expect(req.request.method).toBe('GET');
    req.flush([]);
    expect(await pending).toEqual([]);
  });

  it('runs the upload flow: intent with idempotency key, presigned PUT, webhook confirm', async () => {
    const intentPromise = service.createUploadIntent({
      fileName: 'lesson.mp4',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      courseId: 'c1',
      type: 'TUTORIAL',
      lessonName: 'Intro',
      lessonDescription: 'Intro lesson',
      sectionName: 'Term One',
      position: 1,
    });
    const intentReq = http.expectOne('/api/v1/uploads');
    expect(intentReq.request.method).toBe('POST');
    expect(intentReq.request.headers.get('Idempotency-Key')).toBeTruthy();
    const upload = {
      presignedUrl: 'https://s3.local/bucket/key?sig=1',
      objectKey: 'courses/c1/tutorials/uuid-lesson.mp4',
      method: 'PUT',
      expiresInSeconds: 900,
      requiredHeaders: { 'Content-Type': 'video/mp4' },
      replayed: false,
    };
    intentReq.flush(upload);
    expect(await intentPromise).toEqual(upload);

    const file = new File(['video-bytes'], 'lesson.mp4', { type: 'video/mp4' });
    const putPromise = service.uploadFileToPresignedUrl(upload, file);
    const putReq = http.expectOne(upload.presignedUrl);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.headers.get('Content-Type')).toBe('video/mp4');
    putReq.flush('', { status: 200, statusText: 'OK' });
    await putPromise;

    const confirmPromise = service.confirmUpload(upload.objectKey, 1024);
    const confirmReq = http.expectOne('/api/v1/e2e/uploads/confirm');
    expect(confirmReq.request.method).toBe('POST');
    expect(confirmReq.request.body).toEqual({
      objectKey: upload.objectKey,
      sizeBytes: 1024,
      etag: null,
    });
    confirmReq.flush({
      received: true,
      eventId: 'e2e-1',
      duplicate: false,
      status: 'CONFIRMED',
      lessonId: 'lesson-1',
      materialId: 'material-1',
    });
    expect((await confirmPromise).lessonId).toBe('lesson-1');
  });

  it('creates link lessons and quizzes under a course', async () => {
    const linkPromise = service.createLinkLesson('c1', {
      name: 'Video',
      description: 'Video description',
      type: 'TUTORIAL',
      sectionName: 'Term One',
      position: 1,
      externalUrl: 'https://www.youtube.com/watch?v=bka20Q9TN6M',
      published: true,
    });
    const linkReq = http.expectOne('/api/v1/courses/c1/lessons/link');
    expect(linkReq.request.method).toBe('POST');
    linkReq.flush({ id: 'l1' });
    expect((await linkPromise).id).toBe('l1');

    const quizPromise = service.createQuiz('c1', {
      name: 'Quiz 1',
      description: 'Quiz 1',
      sectionName: 'Term One',
      position: 2,
      questions: [{ question: '2+2?', choices: ['3', '4'], correctAnswer: '4' }],
    });
    const quizReq = http.expectOne('/api/v1/courses/c1/quizzes');
    expect(quizReq.request.method).toBe('POST');
    quizReq.flush({ id: 'q1', lessonId: 'l2', courseId: 'c1', name: 'Quiz 1', questions: [] });
    expect((await quizPromise).lessonId).toBe('l2');
  });
});
