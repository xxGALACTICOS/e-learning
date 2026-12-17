import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiGrade } from '../courses/api/course-api.models';

export interface ApiTeachingDetailGroup {
  title: string;
  badges: string[];
}

export interface ApiTeacher {
  id: number;
  firstName: string;
  lastName: string;
  specialization: string | null;
  bio: string | null;
  subject: string | null;
  profileImageUrl: string | null;
  publishedCourseCount?: number;
}

export interface ApiTeacherProfile {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  specialization: string | null;
  bio: string | null;
  subject: string | null;
  profileImageUrl: string | null;
  teachingDetails: ApiTeachingDetailGroup[];
  status: string;
}

export interface ApiTeacherPublicCourse {
  id: string;
  name: string;
  description: string | null;
  grade: ApiGrade;
  price: number;
  coverImage: string | null;
  subject: string | null;
}

export interface ApiTeacherPublicProfile {
  id: number;
  firstName: string;
  lastName: string;
  specialization: string | null;
  bio: string | null;
  subject: string | null;
  profileImageUrl: string | null;
  teachingDetails: ApiTeachingDetailGroup[];
  courses: ApiTeacherPublicCourse[];
}

export interface UpdateTeacherProfileInput {
  specialization: string;
  bio: string;
  profileImageUrl: string;
  teachingDetails: ApiTeachingDetailGroup[];
}

@Injectable({ providedIn: 'root' })
export class TeacherApiService {
  private readonly http = inject(HttpClient);

  listPublicTeachers(): Observable<ApiTeacher[]> {
    return this.http.get<ApiTeacher[]>('/api/v1/teachers');
  }

  getPublicTeacher(id: number): Observable<ApiTeacherPublicProfile> {
    return this.http.get<ApiTeacherPublicProfile>(`/api/v1/teachers/${id}`);
  }

  getMyProfile(): Observable<ApiTeacherProfile> {
    return this.http.get<ApiTeacherProfile>('/api/v1/teachers/me');
  }

  updateMyProfile(input: UpdateTeacherProfileInput): Observable<ApiTeacherProfile> {
    return this.http.patch<ApiTeacherProfile>('/api/v1/teachers/me', input);
  }

  uploadMyAvatar(file: File): Observable<ApiTeacherProfile> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<ApiTeacherProfile>('/api/v1/teachers/me/avatar', body);
  }
}
