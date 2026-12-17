import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiGrade } from '../../courses/api/course-api.models';

export type ApiEngagementLevel = 'HIGH' | 'MODERATE' | 'AT_RISK';

export interface ApiInstructorCourseProgressSummary {
  courseId: string;
  courseTitle: string;
  studentCount: number;
  totalLessons: number;
  averageCompletion: number;
  averageQuizScore: number | null;
  pendingHomeworks: number;
}

export interface ApiInstructorStudentProgressRow {
  id: string;
  studentId: number;
  studentName: string;
  studentPhone: string;
  studentYear: ApiGrade;
  courseId: string;
  courseTitle: string;
  enrolledAt: string;
  completedLessons: number;
  totalLessons: number;
  completionPercent: number;
  quizAttempts: number;
  averageQuizScore: number | null;
  homeworkSubmittedCount: number;
  homeworkGradedCount: number;
  homeworkPendingCount: number;
  lastActivityAt: string | null;
  engagement: ApiEngagementLevel;
}

export interface ApiInstructorProgressDashboard {
  totalEnrollments: number;
  averageCompletion: number;
  averageQuizScore: number | null;
  atRiskCount: number;
  courseSummaries: ApiInstructorCourseProgressSummary[];
  students: ApiInstructorStudentProgressRow[];
  totalFilteredStudents: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface InstructorProgressQuery {
  courseId?: string;
  search?: string;
  engagement?: ApiEngagementLevel;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class InstructorAnalyticsService {
  private readonly http = inject(HttpClient);

  getProgress(query: InstructorProgressQuery = {}): Observable<ApiInstructorProgressDashboard> {
    let params = new HttpParams()
      .set('page', query.page ?? 0)
      .set('size', query.size ?? 20);
    if (query.courseId && query.courseId !== 'all') {
      params = params.set('courseId', query.courseId);
    }
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.engagement) {
      params = params.set('engagement', query.engagement);
    }
    return this.http.get<ApiInstructorProgressDashboard>('/api/v1/instructor/progress', { params });
  }
}
