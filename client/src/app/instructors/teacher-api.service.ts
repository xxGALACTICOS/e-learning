import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ApiTeacher {
  id: number;
  firstName: string;
  lastName: string;
  specialization: string | null;
  bio: string | null;
  subject: string | null;
}

@Injectable({ providedIn: 'root' })
export class TeacherApiService {
  private readonly http = inject(HttpClient);

  listPublicTeachers(): Observable<ApiTeacher[]> {
    return this.http.get<ApiTeacher[]>('/api/v1/teachers');
  }
}
