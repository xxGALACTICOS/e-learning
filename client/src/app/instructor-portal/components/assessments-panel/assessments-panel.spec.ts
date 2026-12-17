import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiHomeworkSubmission } from '../../../lessons/services/homework.service';
import { AssessmentsPanel } from './assessments-panel';

const PENDING_SUBMISSION: ApiHomeworkSubmission = {
  id: 'sub-10',
  courseId: 'course-1',
  courseName: 'Calculus',
  sectionName: 'Limits',
  lessonId: 'lesson-hw-1',
  lessonName: 'Limits Sheet 1',
  studentId: 3,
  studentName: 'Omar Hassan',
  studentYear: 'SEC_3',
  fileName: 'limits.pdf',
  contentType: 'application/pdf',
  sizeBytes: 4096,
  downloadUrl: '/api/v1/homework-submissions/sub-10/file',
  status: 'SUBMITTED',
  score: null,
  maxScore: 20,
  feedback: null,
  submittedAt: '2026-04-02T14:00:00',
  gradedAt: null,
};

describe('AssessmentsPanel', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssessmentsPanel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads persistent homework submissions and grades a submission via backend API', () => {
    const fixture = TestBed.createComponent(AssessmentsPanel);
    fixture.detectChanges();

    http.expectOne('/api/v1/homework-submissions').flush([PENDING_SUBMISSION]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Omar Hassan');
    expect(fixture.nativeElement.textContent).toContain('limits.pdf');
    expect(fixture.componentInstance.pendingCount()).toBe(1);

    const sub = fixture.componentInstance.submissions()[0];
    fixture.componentInstance.startGrading(sub);
    fixture.componentInstance.gradeForm.setValue({ score: 19, feedback: 'Clear proof.' });
    fixture.componentInstance.submitGrade(sub);

    const gradeReq = http.expectOne('/api/v1/homework-submissions/sub-10/grade');
    expect(gradeReq.request.method).toBe('PATCH');
    expect(gradeReq.request.body).toEqual({ score: 19, maxScore: 20, feedback: 'Clear proof.' });
    gradeReq.flush({
      ...PENDING_SUBMISSION,
      status: 'GRADED',
      score: 19,
      feedback: 'Clear proof.',
      gradedAt: '2026-04-02T16:00:00',
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.pendingCount()).toBe(0);
    expect(fixture.componentInstance.gradedCount()).toBe(1);
    expect(fixture.componentInstance.averageGrade()).toBe(95);
    expect(fixture.nativeElement.textContent).toContain('تم حفظ الدرجة (19/20)');
  });

  it('shows a visible error state when loading submissions fails', () => {
    const fixture = TestBed.createComponent(AssessmentsPanel);
    fixture.detectChanges();

    http
      .expectOne('/api/v1/homework-submissions')
      .flush({ detail: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.componentInstance.loadError()).toBe('تعذر تحميل تسليمات الواجبات.');
    expect(fixture.nativeElement.textContent).toContain('تعذر تحميل تسليمات الواجبات.');
  });
});
