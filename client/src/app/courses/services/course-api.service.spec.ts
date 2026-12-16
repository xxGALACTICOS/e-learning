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

  it('loads the instructor courses from the paged catalog endpoint', async () => {
    const pending = service.listMyCourses();
    const req = http.expectOne('/api/v1/courses?page=0&size=100');
    expect(req.request.method).toBe('GET');
    req.flush({ content: [{ id: 'c1', name: 'Math' }], totalElements: 1 });
    expect(await pending).toEqual([{ id: 'c1', name: 'Math' }]);
  });

  it('loads all courses for admins from the paged /api/v1/courses response', async () => {
    const pending = service.listAllCourses('SEC_3');
    const req = http.expectOne('/api/v1/courses?page=0&size=100&grade=SEC_3');
    expect(req.request.method).toBe('GET');
    req.flush({ content: [{ id: 'c1', name: 'Math' }], totalElements: 1 });
    const courses = await pending;
    expect(courses.length).toBe(1);
    expect(courses[0].id).toBe('c1');
  });

  it('loads a course, materials, and grade options', async () => {
    const coursePending = service.getCourse('c1');
    const courseReq = http.expectOne('/api/v1/courses/c1');
    expect(courseReq.request.method).toBe('GET');
    courseReq.flush({ id: 'c1', name: 'Math', lessons: [] });
    expect((await coursePending).id).toBe('c1');

    const materialsPending = service.listAllMaterials();
    const materialsReq = http.expectOne('/api/v1/courses/materials');
    expect(materialsReq.request.method).toBe('GET');
    materialsReq.flush([]);
    await materialsPending;

    const courseMaterialsPending = service.listCourseMaterials('c1');
    const courseMaterialsReq = http.expectOne('/api/v1/courses/c1/materials');
    expect(courseMaterialsReq.request.method).toBe('GET');
    courseMaterialsReq.flush([]);
    await courseMaterialsPending;

    const gradesPending = service.listGrades();
    const gradesReq = http.expectOne('/api/v1/grades');
    expect(gradesReq.request.method).toBe('GET');
    gradesReq.flush([{ code: 'SEC_1', displayName: 'First Secondary' }]);
    expect((await gradesPending)[0].code).toBe('SEC_1');
  });

  it('creates and updates courses and deletes them', async () => {
    const createPending = service.createCourse({
      name: 'Algebra',
      description: 'Basics',
      grade: 'SEC_1',
      price: 150,
    });
    const createReq = http.expectOne('/api/v1/courses');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ id: 'c1', name: 'Algebra' });
    expect((await createPending).id).toBe('c1');

    const updatePending = service.updateCourse('c1', { price: 200 });
    const updateReq = http.expectOne('/api/v1/courses/c1');
    expect(updateReq.request.method).toBe('PATCH');
    updateReq.flush({ id: 'c1', price: 200 });
    expect((await updatePending).price).toBe(200);

    const deletePending = service.deleteCourse('c1');
    const deleteReq = http.expectOne('/api/v1/courses/c1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await deletePending;
  });

  it('loads lessons, a single lesson, and a lesson watch URL', async () => {
    const listPending = service.listLessons('c1');
    const listReq = http.expectOne('/api/v1/courses/c1/lessons');
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);
    await listPending;

    const getPending = service.getLesson('c1', 'l1');
    const getReq = http.expectOne('/api/v1/courses/c1/lessons/l1');
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ id: 'l1' });
    expect((await getPending).id).toBe('l1');

    const watchPending = service.watchLesson('c1', 'l1');
    const watchReq = http.expectOne('/api/v1/courses/c1/lessons/l1/watch');
    expect(watchReq.request.method).toBe('GET');
    watchReq.flush({ lessonId: 'l1', url: 'https://signed.example/video.mp4' });
    expect((await watchPending).url).toBe('https://signed.example/video.mp4');
  });

  it('updates only metadata fields supported by the backend and deletes lessons', async () => {
    const updatePending = service.updateLesson('c1', 'l1', {
      name: 'Renamed',
      position: 2,
      published: false,
      content: 'ignored',
      externalUrl: 'ignored',
    });
    const updateReq = http.expectOne('/api/v1/courses/c1/lessons/l1');
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({ name: 'Renamed', position: 2 });
    updateReq.flush({ id: 'l1' });
    await updatePending;

    const deletePending = service.deleteLesson('c1', 'l1');
    const deleteReq = http.expectOne('/api/v1/courses/c1/lessons/l1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await deletePending;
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
    const linkReq = http.expectOne('/api/v1/courses/c1/lessons');
    expect(linkReq.request.method).toBe('POST');
    expect(linkReq.request.body).toMatchObject({
      name: 'Video',
      type: 'TUTORIAL',
      youtubeUrl: 'https://www.youtube.com/watch?v=bka20Q9TN6M',
      position: 1,
    });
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

  it('gets, submits, and fetches quiz results', async () => {
    const getPending = service.getQuiz('l1');
    const getReq = http.expectOne('/api/v1/lessons/l1/quiz');
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ lessonId: 'l1', questions: [] });
    await getPending;

    const submitPending = service.submitQuiz('l1', ['4', '2']);
    const submitReq = http.expectOne('/api/v1/lessons/l1/quiz/submit');
    expect(submitReq.request.method).toBe('POST');
    expect(submitReq.request.body).toEqual({ answers: ['4', '2'] });
    submitReq.flush({ id: 1, lessonId: 'l1', score: 1, totalQuestions: 2 });
    expect((await submitPending).score).toBe(1);

    const resultsPending = service.getQuizResults('l1');
    const resultsReq = http.expectOne('/api/v1/lessons/l1/quiz/results');
    expect(resultsReq.request.method).toBe('GET');
    resultsReq.flush({ id: 1, lessonId: 'l1', score: 1, totalQuestions: 2 });
    expect((await resultsPending).totalQuestions).toBe(2);
  });
});
