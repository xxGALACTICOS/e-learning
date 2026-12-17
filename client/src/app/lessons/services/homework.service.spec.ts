import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StudentLearningService } from '../../courses/api/student-learning.service';
import { ApiHomeworkSubmission, HomeworkService } from './homework.service';

const SAMPLE_SUBMISSION: ApiHomeworkSubmission = {
  id: 'sub-1',
  courseId: 'course-1',
  courseName: 'Calculus',
  sectionName: 'Limits',
  lessonId: 'lesson-hw',
  lessonName: 'Sheet 1',
  studentId: 7,
  studentName: 'Sara Student',
  studentYear: 'SEC_3',
  fileName: 'sheet1.pdf',
  contentType: 'application/pdf',
  sizeBytes: 2048,
  downloadUrl: '/api/v1/homework-submissions/sub-1/file',
  status: 'SUBMITTED',
  score: null,
  maxScore: 20,
  feedback: null,
  submittedAt: '2026-04-01T10:00:00',
  gradedAt: null,
};

describe('HomeworkService', () => {
  let service: HomeworkService;
  let learning: StudentLearningService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HomeworkService);
    learning = TestBed.inject(StudentLearningService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('returns null when GET /me responds with 404 and propagates non-404 errors', () => {
    let result: ApiHomeworkSubmission | null | undefined;
    service.getMySubmission('lesson-hw').subscribe((res) => (result = res));
    http
      .expectOne('/api/v1/lessons/lesson-hw/homework/submission/me')
      .flush({ detail: 'Not found' }, { status: 404, statusText: 'Not Found' });
    expect(result).toBeNull();

    let statusCode: number | undefined;
    service.getMySubmission('lesson-hw').subscribe({
      error: (err) => (statusCode = err.status),
    });
    http
      .expectOne('/api/v1/lessons/lesson-hw/homework/submission/me')
      .flush({ detail: 'Server error' }, { status: 500, statusText: 'Server Error' });
    expect(statusCode).toBe(500);
  });

  it('uploads multipart FormData and increments student learning activityVersion', () => {
    const before = learning.activityVersion();
    const file = new File(['%PDF-1.4'], 'sheet1.pdf', { type: 'application/pdf' });
    let uploaded: ApiHomeworkSubmission | undefined;

    service.uploadSubmission('lesson-hw', file).subscribe((res) => (uploaded = res));

    const req = http.expectOne('/api/v1/lessons/lesson-hw/homework/submission');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    req.flush(SAMPLE_SUBMISSION);

    expect(uploaded?.id).toBe('sub-1');
    expect(learning.activityVersion()).toBe(before + 1);
  });

  it('lists staff submissions with optional filters and grades via PATCH', () => {
    let rows: ApiHomeworkSubmission[] = [];
    service
      .listInstructorSubmissions({ courseId: 'course-1', status: 'SUBMITTED' })
      .subscribe((res) => (rows = res));

    const listReq = http.expectOne(
      (r) =>
        r.url === '/api/v1/homework-submissions' &&
        r.params.get('courseId') === 'course-1' &&
        r.params.get('status') === 'SUBMITTED',
    );
    listReq.flush([SAMPLE_SUBMISSION]);
    expect(rows).toHaveLength(1);

    let graded: ApiHomeworkSubmission | undefined;
    service
      .gradeSubmission('sub-1', { score: 18, maxScore: 20, feedback: 'Great job' })
      .subscribe((res) => (graded = res));

    const gradeReq = http.expectOne('/api/v1/homework-submissions/sub-1/grade');
    expect(gradeReq.request.method).toBe('PATCH');
    expect(gradeReq.request.body).toEqual({ score: 18, maxScore: 20, feedback: 'Great job' });
    gradeReq.flush({ ...SAMPLE_SUBMISSION, status: 'GRADED', score: 18, feedback: 'Great job' });
    expect(graded?.status).toBe('GRADED');
    expect(graded?.score).toBe(18);
  });
});
