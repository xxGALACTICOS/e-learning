import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import { ApiGrade } from '../../courses/api/course-api.models';
import { ApiHomeworkSubmission } from '../../lessons/services/homework.service';

export interface ApiStudentProfile {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: ApiGrade;
}

export interface ApiDashboardCourseSummary {
  courseId: string;
  courseName: string;
  coverImage: string | null;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  completedQuizzes: number;
  averageGrade: number | null;
}

export interface ApiStudentDashboard {
  enrolledCourses: number;
  overallProgress: number;
  completedQuizzes: number;
  courses: ApiDashboardCourseSummary[];
}

export interface ApiStudentQuizResult {
  id: number;
  courseId: string;
  courseName: string;
  lessonId: string;
  lessonName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
}

export interface StudentProfileOverview {
  profile: ApiStudentProfile;
  dashboard: ApiStudentDashboard;
  quizResults: ApiStudentQuizResult[];
  homeworkSubmissions: ApiHomeworkSubmission[];
}

@Injectable({ providedIn: 'root' })
export class StudentProfileService {
  private readonly http = inject(HttpClient);

  getProfile(): Observable<ApiStudentProfile> {
    return this.http.get<ApiStudentProfile>('/api/v1/students/me');
  }

  getDashboard(): Observable<ApiStudentDashboard> {
    return this.http.get<ApiStudentDashboard>('/api/v1/students/me/dashboard');
  }

  getQuizResults(): Observable<ApiStudentQuizResult[]> {
    return this.http.get<ApiStudentQuizResult[]>('/api/v1/students/me/quiz-results');
  }

  getHomeworkSubmissions(): Observable<ApiHomeworkSubmission[]> {
    return this.http.get<ApiHomeworkSubmission[]>('/api/v1/students/me/homework-submissions');
  }

  loadOverview(): Observable<StudentProfileOverview> {
    return forkJoin({
      profile: this.getProfile(),
      dashboard: this.getDashboard(),
      quizResults: this.getQuizResults(),
      homeworkSubmissions: this.getHomeworkSubmissions(),
    });
  }
}
