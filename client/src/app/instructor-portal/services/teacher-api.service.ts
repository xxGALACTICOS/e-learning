import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiSubject } from '../../courses/models/course-api.model';

export interface ApiTeacherProfile {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  specialization: string | null;
  bio: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  subject?: ApiSubject | null;
  image?: string | null;
}

export interface ApiUpdateTeacherProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  password?: string;
  subject?: ApiSubject;
  bio?: string;
  image?: string;
}

export interface ApiTeacherRegisterPayload {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  password: string;
  specialization?: string;
  bio?: string;
}

export interface ApiTeacherRegistrationResponse {
  teacherId: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  message: string;
}

export interface ApiAdminCreateTeacherPayload {
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
  confirmPassword: string;
  subject: ApiSubject;
}

export interface ApiAdminCreateTeacherResponse {
  teacherId: number;
  firstName: string;
  lastName: string;
  phone: string;
  subject: ApiSubject;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  message: string;
}

export interface ApiTeacherInviteResponse {
  inviteId: string;
  token: string;
  signupUrl: string;
  expiresAt: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  subject: ApiSubject | null;
}

export interface ApiTeacherInvitePublicResponse {
  valid: boolean;
  expiresAt: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  subject: ApiSubject | null;
}

export interface ApiCompleteTeacherInvitePayload {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  password: string;
  subject: ApiSubject;
  specialization?: string;
  bio?: string;
}

export interface ApiCreateTeacherInvitePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  subject?: ApiSubject;
  note?: string;
  expiresInHours?: number;
}

const API = '/api/v1';

@Injectable({ providedIn: 'root' })
export class TeacherApiService {
  private readonly http = inject(HttpClient);

  getMyProfile(): Promise<ApiTeacherProfile> {
    return firstValueFrom(this.http.get<ApiTeacherProfile>(`${API}/teachers/me`));
  }

  updateMyProfile(payload: ApiUpdateTeacherProfilePayload): Promise<ApiTeacherProfile> {
    return firstValueFrom(
      this.http.patch<ApiTeacherProfile>(`${API}/teachers/me`, payload),
    );
  }

  register(payload: ApiTeacherRegisterPayload): Promise<ApiTeacherRegistrationResponse> {
    return firstValueFrom(
      this.http.post<ApiTeacherRegistrationResponse>(`${API}/teachers/register`, payload),
    );
  }

  createTeacher(
    payload: ApiAdminCreateTeacherPayload,
  ): Promise<ApiAdminCreateTeacherResponse> {
    return firstValueFrom(
      this.http.post<ApiAdminCreateTeacherResponse>(`${API}/admin/teachers`, payload),
    );
  }

  /** Admin-only: creates a one-time teacher signup invite and returns its token + signup URL. */
  createInvite(
    payload: ApiCreateTeacherInvitePayload = {},
  ): Promise<ApiTeacherInviteResponse> {
    return firstValueFrom(
      this.http.post<ApiTeacherInviteResponse>(`${API}/admin/teachers/invites`, payload),
    );
  }

  /** Public: validates an invite token and returns prefilled fields for the signup form. */
  getInvite(token: string): Promise<ApiTeacherInvitePublicResponse> {
    return firstValueFrom(
      this.http.get<ApiTeacherInvitePublicResponse>(
        `${API}/teachers/invites/${encodeURIComponent(token)}`,
      ),
    );
  }

  /** Public: completes teacher signup via a one-time invite token. */
  completeInvite(
    token: string,
    payload: ApiCompleteTeacherInvitePayload,
  ): Promise<ApiTeacherInvitePublicResponse> {
    return firstValueFrom(
      this.http.post<ApiTeacherInvitePublicResponse>(
        `${API}/teachers/invites/${encodeURIComponent(token)}/complete`,
        payload,
      ),
    );
  }
}
