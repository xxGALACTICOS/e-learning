import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiInstructorProgressDashboard } from '../../services/instructor-analytics.service';
import { PortalProgressPanel } from './progress-panel';

const SAMPLE_DASHBOARD: ApiInstructorProgressDashboard = {
  totalEnrollments: 2,
  averageCompletion: 50,
  averageQuizScore: 60,
  atRiskCount: 1,
  courseSummaries: [
    {
      courseId: 'course-1',
      courseTitle: 'Calculus III',
      studentCount: 2,
      totalLessons: 4,
      averageCompletion: 50,
      averageQuizScore: 60,
      pendingHomeworks: 1,
    },
  ],
  students: [
    {
      id: '1::course-1',
      studentId: 1,
      studentName: 'Nour Adel',
      studentPhone: '01011111111',
      studentYear: 'SEC_3',
      courseId: 'course-1',
      courseTitle: 'Calculus III',
      enrolledAt: '2026-04-01T09:00:00',
      completedLessons: 4,
      totalLessons: 4,
      completionPercent: 100,
      quizAttempts: 1,
      averageQuizScore: 90,
      homeworkSubmittedCount: 1,
      homeworkGradedCount: 0,
      homeworkPendingCount: 1,
      lastActivityAt: '2026-04-02T12:00:00',
      engagement: 'HIGH',
    },
    {
      id: '2::course-1',
      studentId: 2,
      studentName: 'Karim Tarek',
      studentPhone: '01022222222',
      studentYear: 'SEC_3',
      courseId: 'course-1',
      courseTitle: 'Calculus III',
      enrolledAt: '2026-04-01T10:00:00',
      completedLessons: 0,
      totalLessons: 4,
      completionPercent: 0,
      quizAttempts: 1,
      averageQuizScore: 30,
      homeworkSubmittedCount: 0,
      homeworkGradedCount: 0,
      homeworkPendingCount: 0,
      lastActivityAt: '2026-04-01T10:00:00',
      engagement: 'AT_RISK',
    },
  ],
  totalFilteredStudents: 2,
  page: 0,
  size: 20,
  totalPages: 1,
};

describe('PortalProgressPanel', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalProgressPanel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads real instructor progress KPIs, course summaries, and student roster from the backend', () => {
    const fixture = TestBed.createComponent(PortalProgressPanel);
    fixture.detectChanges();

    const initialReq = http.expectOne(
      (req) =>
        req.url === '/api/v1/instructor/progress' &&
        req.params.get('page') === '0' &&
        req.params.get('size') === '20',
    );
    initialReq.flush(SAMPLE_DASHBOARD);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Nour Adel');
    expect(text).toContain('Karim Tarek');
    expect(text).toContain('Calculus III');
    expect(text).toContain('بحاجة لمتابعة');
    expect(fixture.componentInstance.atRiskCount()).toBe(1);
    expect(fixture.componentInstance.averageScore()).toBe(60);

    // Changing engagement filter queries the backend with engagement=AT_RISK
    fixture.componentInstance.setEngagementFilter('At Risk');
    fixture.detectChanges();

    const filteredReq = http.expectOne(
      (req) =>
        req.url === '/api/v1/instructor/progress' && req.params.get('engagement') === 'AT_RISK',
    );
    filteredReq.flush({
      ...SAMPLE_DASHBOARD,
      students: [SAMPLE_DASHBOARD.students[1]],
      totalFilteredStudents: 1,
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.progressRows()).toHaveLength(1);
    expect(fixture.componentInstance.progressRows()[0].studentName).toBe('Karim Tarek');
  });

  it('renders an explicit error state instead of fake progress data on API failure', () => {
    const fixture = TestBed.createComponent(PortalProgressPanel);
    fixture.detectChanges();

    http
      .expectOne((req) => req.url === '/api/v1/instructor/progress')
      .flush({ detail: 'Unavailable' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.componentInstance.loadError()).toBe('تعذر تحميل بيانات تقدم الطلاب.');
    expect(fixture.nativeElement.textContent).toContain('تعذر تحميل بيانات تقدم الطلاب.');
  });
});
