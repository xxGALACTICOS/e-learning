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
    const req = http.expectOne('/api/v1/courses?mine=true&page=0&size=100');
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

  it('updates lesson metadata and content fields, and deletes lessons', async () => {
    const updatePending = service.updateLesson('c1', 'l1', {
      name: 'Renamed',
      position: 2,
      published: false,
      content: 'Notes body',
      externalUrl: 'https://example.com/video',
    });
    const updateReq = http.expectOne('/api/v1/courses/c1/lessons/l1');
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({
      name: 'Renamed',
      position: 2,
      published: false,
      content: 'Notes body',
      externalUrl: 'https://example.com/video',
    });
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
    const confirmReq = http.expectOne('/api/v1/uploads/confirm');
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
  it('loads and updates a quiz with its answer key for instructor editing', async () => {
    const loadPending = service.getQuizForEdit('c1', 'l1');
    const loadReq = http.expectOne('/api/v1/courses/c1/quizzes/l1');
    expect(loadReq.request.method).toBe('GET');
    loadReq.flush({
      id: 'q1',
      lessonId: 'l1',
      courseId: 'c1',
      name: 'Quiz 1',
      questions: [{ question: '2+2?', choices: ['3', '4'], correctAnswer: '4' }],
    });
    expect((await loadPending).questions[0].correctAnswer).toBe('4');

    const updatePending = service.updateQuiz('c1', 'l1', {
      name: 'Quiz 1 edited',
      description: 'Updated',
      position: 2,
      published: true,
      questions: [{ question: '3+3?', choices: ['5', '6'], correctAnswer: '6' }],
    });
    const updateReq = http.expectOne('/api/v1/courses/c1/quizzes/l1');
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body.questions[0].correctAnswer).toBe('6');
    updateReq.flush({
      id: 'q1',
      lessonId: 'l1',
      courseId: 'c1',
      name: 'Quiz 1 edited',
      questions: [{ question: '3+3?', choices: ['5', '6'], correctAnswer: '6' }],
    });
    expect((await updatePending).name).toBe('Quiz 1 edited');
  });

  it('runs the homework upload, submission, listing, deletion and grading endpoints', async () => {
    const intentPending = service.createHomeworkUploadIntent({
      fileName: 'answers.pdf',
      contentType: 'application/pdf',
      sizeBytes: 2048,
    });
    const intentReq = http.expectOne('/api/v1/uploads/homework');
    expect(intentReq.request.method).toBe('POST');
    intentReq.flush({
      presignedUrl: 'https://s3.local/bucket/answers.pdf?sig=1',
      objectKey: 'homework-submissions/uuid/answers.pdf',
      method: 'PUT',
      expiresInSeconds: 900,
      requiredHeaders: { 'Content-Type': 'application/pdf' },
      replayed: false,
    });
    expect((await intentPending).objectKey).toBe('homework-submissions/uuid/answers.pdf');

    const submission = {
      id: '10',
      lessonId: 'l1',
      lessonTitle: 'Homework 1',
      lectureTitle: 'Week 1',
      courseId: 'c1',
      courseTitle: 'Math',
      studentId: 1,
      studentName: 'Sara Ali',
      studentYear: 'SEC_1',
      content: null,
      fileUrl: 'https://cdn.example/answers.pdf',
      objectKey: 'homework-submissions/uuid/answers.pdf',
      fileName: 'answers.pdf',
      fileSize: '2.0 KB',
      contentType: 'application/pdf',
      status: 'Pending' as const,
      score: null,
      maxScore: 20,
      feedback: null,
      submittedAt: '2026-12-16T12:00:00',
      gradedAt: null,
    };

    const submitPending = service.submitHomework('l1', {
      objectKey: submission.objectKey,
      fileName: 'answers.pdf',
      fileSize: 2048,
      contentType: 'application/pdf',
      maxScore: 20,
    });
    const submitReq = http.expectOne('/api/v1/lessons/l1/homework');
    expect(submitReq.request.method).toBe('POST');
    expect(submitReq.request.body.objectKey).toBe(submission.objectKey);
    submitReq.flush(submission);
    expect((await submitPending).id).toBe('10');

    const getPending = service.getMyHomework('l1');
    const getReq = http.expectOne('/api/v1/lessons/l1/homework/me');
    expect(getReq.request.method).toBe('GET');
    getReq.flush(submission);
    expect((await getPending).studentName).toBe('Sara Ali');

    const minePending = service.listMyHomework();
    const mineReq = http.expectOne('/api/v1/homework/me');
    expect(mineReq.request.method).toBe('GET');
    mineReq.flush([submission]);
    expect((await minePending).length).toBe(1);

    const coursePending = service.listCourseHomeworkSubmissions('c1');
    const courseReq = http.expectOne('/api/v1/courses/c1/homework/submissions');
    expect(courseReq.request.method).toBe('GET');
    courseReq.flush([submission]);
    expect((await coursePending)[0].courseId).toBe('c1');

    const allPending = service.listAllHomeworkSubmissions();
    const allReq = http.expectOne('/api/v1/homework/submissions');
    expect(allReq.request.method).toBe('GET');
    allReq.flush([submission]);
    expect((await allPending)[0].id).toBe('10');

    const gradePending = service.gradeHomework('10', { score: 18, feedback: 'Nice work' });
    const gradeReq = http.expectOne('/api/v1/homework/submissions/10');
    expect(gradeReq.request.method).toBe('PATCH');
    expect(gradeReq.request.body).toEqual({ score: 18, feedback: 'Nice work' });
    gradeReq.flush({ ...submission, status: 'Graded', score: 18, feedback: 'Nice work' });
    expect((await gradePending).status).toBe('Graded');

    const deletePending = service.deleteMyHomework('l1');
    const deleteReq = http.expectOne('/api/v1/lessons/l1/homework/me');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await deletePending;
  });

  it('loads public catalog data and instructor progress', async () => {
    const coursesPending = service.listPublicCourses({ grade: 'SEC_1', subject: 'MATHEMATICS', search: 'algebra' });
    const coursesReq = http.expectOne(
      '/api/v1/public/courses?grade=SEC_1&subject=MATHEMATICS&search=algebra',
    );
    expect(coursesReq.request.method).toBe('GET');
    coursesReq.flush([{ id: 'c1', name: 'Algebra', description: '', grade: 'SEC_1', price: 100, coverImage: null }]);
    expect((await coursesPending)[0].id).toBe('c1');

    const coursePending = service.getPublicCourse('c1');
    const courseReq = http.expectOne('/api/v1/public/courses/c1');
    expect(courseReq.request.method).toBe('GET');
    courseReq.flush({ course: { id: 'c1', name: 'Algebra' }, lessons: [] });
    expect((await coursePending).course.name).toBe('Algebra');

    const instructorsPending = service.listPublicInstructors();
    const instructorsReq = http.expectOne('/api/v1/public/instructors');
    expect(instructorsReq.request.method).toBe('GET');
    instructorsReq.flush([]);
    await instructorsPending;

    const instructorPending = service.getPublicInstructor('maya-hassan');
    const instructorReq = http.expectOne('/api/v1/public/instructors/maya-hassan');
    expect(instructorReq.request.method).toBe('GET');
    instructorReq.flush({ instructor: { id: 2, username: 'maya-hassan' }, courses: [] });
    expect((await instructorPending).instructor.id).toBe(2);

    const progressPending = service.getInstructorProgress('c1');
    const progressReq = http.expectOne('/api/v1/instructor/progress?courseId=c1');
    expect(progressReq.request.method).toBe('GET');
    progressReq.flush([
      {
        id: 1,
        studentId: 5,
        studentName: 'Sara Ali',
        studentYear: 'SEC_1',
        courseId: 'c1',
        courseTitle: 'Algebra',
        totalLessons: 4,
        completedLessons: 2,
        completionPercent: 50,
        averageScore: 80,
        engagement: 'High',
      },
    ]);
    expect((await progressPending)[0].completionPercent).toBe(50);
  });

});
