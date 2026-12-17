import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface ApiEnrollment {
  id: number;
  courseId: string;
}

export interface ApiQuiz {
  lessonId: string;
  questions: { question: string; choices: string[]; imageUrl: string | null }[];
}

export interface ApiQuizResult {
  score: number;
  totalQuestions: number;
}

/** Student-only endpoints: enrolling in a course and taking its quizzes. */
@Injectable({ providedIn: 'root' })
export class StudentLearningService {
  private readonly http = inject(HttpClient);

  isEnrolled(courseId: string): Observable<boolean> {
    return this.http
      .get<ApiEnrollment[]>('/api/v1/enrollments/me')
      .pipe(map((list) => list.some((entry) => entry.courseId === courseId)));
  }

  /** Redeeming a code enrolls the student in the whole course. */
  redeem(courseId: string, code: string): Observable<ApiEnrollment> {
    return this.http.post<ApiEnrollment>('/api/v1/access-codes/redeem', { courseId, code });
  }

  getQuiz(lessonId: string): Observable<ApiQuiz> {
    return this.http.get<ApiQuiz>(this.quizUrl(lessonId));
  }

  getQuizResult(lessonId: string): Observable<ApiQuizResult> {
    return this.http.get<ApiQuizResult>(`${this.quizUrl(lessonId)}/results`);
  }

  submitQuiz(lessonId: string, answers: string[]): Observable<ApiQuizResult> {
    return this.http.post<ApiQuizResult>(`${this.quizUrl(lessonId)}/submit`, { answers });
  }

  private quizUrl(lessonId: string): string {
    return `/api/v1/lessons/${encodeURIComponent(lessonId)}/quiz`;
  }
}
