import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiGrade, ApiSubject } from '../../courses/models/course-api.model';

const API = '/api/v1';

export interface ApiAdminTeacher {
  teacherId: number;
  userId: number | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  specialization: string | null;
  bio: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  registeredAt: string | null;
}

export interface ApiAdminStudent {
  id: number;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  year: ApiGrade;
  createdAt?: string | null;
}

export interface ApiUpdateStudentPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  password?: string;
  year?: ApiGrade;
}

export interface ApiAdminEnrollment {
  id: number;
  studentId: number;
  studentName: string | null;
  studentPhone: string | null;
  studentYear: ApiGrade | null;
  courseId: string;
  courseName: string | null;
  courseGrade: ApiGrade | null;
  enrolledAt: string | null;
}

export interface ApiCreateEnrollmentPayload {
  studentId: number;
  courseId: string;
}

export interface ApiAdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  pendingTeachers: number;
}

export interface ApiUpdateTeacherPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  password?: string;
  subject?: ApiSubject;
  bio?: string;
}

export interface ApiAccessCode {
  id: number;
  code: string;
  courseId: string;
  batchId: string | null;
  used: boolean;
  usedBy: string | null;
  usedAt: string | null;
  createdAt: string;
}

export interface ApiAccessCodeBatch {
  batchId: string;
  courseId: string;
  createdAt: string;
  codes: ApiAccessCode[];
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  listTeachers(): Promise<ApiAdminTeacher[]> {
    return firstValueFrom(this.http.get<ApiAdminTeacher[]>(`${API}/admin/teachers`));
  }

  updateTeacher(teacherId: number, payload: ApiUpdateTeacherPayload): Promise<ApiAdminTeacher> {
    return firstValueFrom(
      this.http.patch<ApiAdminTeacher>(`${API}/admin/teachers/${teacherId}`, payload),
    );
  }

  async deleteTeacher(teacherId: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${API}/admin/teachers/${teacherId}`));
  }

  listStudents(): Promise<ApiAdminStudent[]> {
    return firstValueFrom(this.http.get<ApiAdminStudent[]>(`${API}/admin/students`));
  }

  updateStudent(
    studentId: number,
    payload: ApiUpdateStudentPayload,
  ): Promise<ApiAdminStudent> {
    return firstValueFrom(
      this.http.patch<ApiAdminStudent>(`${API}/admin/students/${studentId}`, payload),
    );
  }

  async deleteStudent(studentId: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${API}/admin/students/${studentId}`));
  }

  listEnrollments(): Promise<ApiAdminEnrollment[]> {
    return firstValueFrom(this.http.get<ApiAdminEnrollment[]>(`${API}/admin/enrollments`));
  }

  createEnrollment(payload: ApiCreateEnrollmentPayload): Promise<ApiAdminEnrollment> {
    return firstValueFrom(
      this.http.post<ApiAdminEnrollment>(`${API}/admin/enrollments`, payload),
    );
  }

  async deleteEnrollment(enrollmentId: number): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${API}/admin/enrollments/${enrollmentId}`),
    );
  }

  approveTeacher(teacherId: number): Promise<unknown> {
    return firstValueFrom(
      this.http.post<unknown>(`${API}/admin/teachers/${teacherId}/approve`, {}),
    );
  }

  rejectTeacher(teacherId: number): Promise<unknown> {
    return firstValueFrom(
      this.http.post<unknown>(`${API}/admin/teachers/${teacherId}/reject`, {}),
    );
  }

  getStats(): Promise<ApiAdminStats> {
    return firstValueFrom(this.http.get<ApiAdminStats>(`${API}/admin/stats`));
  }

  generateAccessCodes(courseId: string, count: number): Promise<ApiAccessCodeBatch> {
    return firstValueFrom(
      this.http.post<ApiAccessCodeBatch>(`${API}/access-codes/generate`, { courseId, count }),
    );
  }

  listAccessCodeBatches(courseId: string): Promise<ApiAccessCodeBatch[]> {
    return firstValueFrom(
      this.http.get<ApiAccessCodeBatch[]>(
        `${API}/access-codes?courseId=${encodeURIComponent(courseId)}`,
      ),
    );
  }
}
