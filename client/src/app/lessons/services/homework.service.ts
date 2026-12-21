import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap, throwError } from 'rxjs';
import { ApiGrade } from '../../courses/api/course-api.models';
import { StudentLearningService } from '../../courses/api/student-learning.service';

export type ApiHomeworkSubmissionStatus = 'SUBMITTED' | 'GRADED';

export interface ApiHomeworkSubmission {
  id: string;
  courseId: string;
  courseName: string;
  sectionName: string | null;
  lessonId: string;
  lessonName: string;
  studentId: number;
  studentName: string;
  studentYear: ApiGrade;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  downloadUrl: string;
  status: ApiHomeworkSubmissionStatus;
  score: number | null;
  maxScore: number;
  feedback: string | null;
  submittedAt: string;
  gradedAt: string | null;
}

export interface GradeHomeworkInput {
  score: number;
  maxScore?: number;
  feedback: string;
}

/** Persistent API service for student homework submissions and instructor grading. */
@Injectable({
  providedIn: 'root',
})
export class HomeworkService {
  private readonly http = inject(HttpClient);
  private readonly learning = inject(StudentLearningService);

  getMySubmission(lessonId: string): Observable<ApiHomeworkSubmission | null> {
    return this.http
      .get<ApiHomeworkSubmission>(
        `/api/v1/lessons/${encodeURIComponent(lessonId)}/homework/submission/me`,
      )
      .pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            return of(null);
          }
          return throwError(() => error);
        }),
      );
  }

  uploadSubmission(lessonId: string, file: File): Observable<ApiHomeworkSubmission> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http
      .post<ApiHomeworkSubmission>(
        `/api/v1/lessons/${encodeURIComponent(lessonId)}/homework/submission`,
        body,
      )
      .pipe(tap(() => this.learning.notifyActivity()));
  }

  deleteMySubmission(lessonId: string): Observable<void> {
    return this.http
      .delete<void>(`/api/v1/lessons/${encodeURIComponent(lessonId)}/homework/submission/me`)
      .pipe(tap(() => this.learning.notifyActivity()));
  }

  listInstructorSubmissions(
    filters: { courseId?: string; status?: ApiHomeworkSubmissionStatus } = {},
  ): Observable<ApiHomeworkSubmission[]> {
    let params = new HttpParams();
    if (filters.courseId && filters.courseId !== 'all') {
      params = params.set('courseId', filters.courseId);
    }
    if (filters.status) {
      params = params.set('status', filters.status);
    }
    return this.http.get<ApiHomeworkSubmission[]>('/api/v1/homework-submissions', { params });
  }

  gradeSubmission(
    submissionId: string,
    input: GradeHomeworkInput,
  ): Observable<ApiHomeworkSubmission> {
    return this.http.patch<ApiHomeworkSubmission>(
      `/api/v1/homework-submissions/${encodeURIComponent(submissionId)}/grade`,
      input,
    );
  }
}
