import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiGrade } from '../../courses/models/course-api.model';
import {
  ApiCourseProgress,
  ApiEnrollment,
  ApiStudentDashboard,
  ApiStudentProfile,
} from '../models/student-api.model';

export interface ApiUpdateStudentProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  year?: ApiGrade;
}

const API = '/api/v1';

@Injectable({ providedIn: 'root' })
export class StudentApiService {
  private readonly http = inject(HttpClient);

  getProfile(): Promise<ApiStudentProfile> {
    return firstValueFrom(this.http.get<ApiStudentProfile>(`${API}/students/me`));
  }

  updateProfile(payload: ApiUpdateStudentProfilePayload): Promise<ApiStudentProfile> {
    return firstValueFrom(
      this.http.patch<ApiStudentProfile>(`${API}/students/me`, payload),
    );
  }

  getDashboard(): Promise<ApiStudentDashboard> {
    return firstValueFrom(this.http.get<ApiStudentDashboard>(`${API}/students/me/dashboard`));
  }

  listEnrollments(): Promise<ApiEnrollment[]> {
    return firstValueFrom(this.http.get<ApiEnrollment[]>(`${API}/enrollments/me`));
  }

  getCourseProgress(courseId: string): Promise<ApiCourseProgress> {
    return firstValueFrom(
      this.http.get<ApiCourseProgress>(`${API}/courses/${courseId}/progress`),
    );
  }

  async completeLesson(lessonId: string): Promise<void> {
    await firstValueFrom(this.http.put<void>(`${API}/lessons/${lessonId}/complete`, null));
  }

  redeemAccessCode(courseId: string, code: string): Promise<ApiEnrollment> {
    return firstValueFrom(
      this.http.post<ApiEnrollment>(`${API}/access-codes/redeem`, { code, courseId }),
    );
  }
}
