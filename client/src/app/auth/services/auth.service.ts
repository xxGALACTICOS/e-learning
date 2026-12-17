import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface AuthUser {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
}

export interface SignupData extends Omit<AuthUser, 'id' | 'role'> {
  password: string;
}

export interface AuthResponse {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string | null;
  role: AuthUser['role'];
}

export interface OtpSendResponse {
  message: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

export interface OtpVerifyResponse {
  verificationToken: string;
  message: string;
}

const API = '/api/auth';
const LEGACY_SESSION_KEY = 'e-learning.session';
const LEGACY_TOKEN_KEY = 'e-learning.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthUser | null>(null);
  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);

  async sendOtp(phone: string, purpose: 'SIGNUP' | 'PASSWORD_RESET', inviteToken?: string): Promise<OtpSendResponse> {
    return firstValueFrom(this.http.post<OtpSendResponse>(`${API}/otp/send`, { phone, purpose, ...(inviteToken ? { inviteToken } : {}) }));
  }

  async verifyOtp(
    phone: string,
    code: string,
    purpose: 'SIGNUP' | 'PASSWORD_RESET',
    inviteToken?: string,
  ): Promise<OtpVerifyResponse> {
    return firstValueFrom(
      this.http.post<OtpVerifyResponse>(`${API}/otp/verify`, { phone, code, purpose, ...(inviteToken ? { inviteToken } : {}) }),
    );
  }

  async signup(data: SignupData, verificationToken: string): Promise<void> {
    const gradeValues: Record<string, string> = {
      '1st Prep': 'PREP_1',
      '2nd Prep': 'PREP_2',
      '3rd Prep': 'PREP_3',
      '1st Secondary': 'SEC_1',
      '2nd Secondary': 'SEC_2',
      '3rd Secondary': 'SEC_3',
    };
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API}/register`, {
        ...data,
        year: gradeValues[data.year] ?? data.year,
        verificationToken,
      }),
    );
    this.setSession(response);
  }

  async validateTeacherInvite(token: string): Promise<{
    valid: boolean; expiresAt: string; firstName: string | null; lastName: string | null;
    phone: string | null; subject: string | null;
  }> {
    return firstValueFrom(this.http.get<{
      valid: boolean; expiresAt: string; firstName: string | null; lastName: string | null;
      phone: string | null; subject: string | null;
    }>(`/api/v1/teachers/invites/${encodeURIComponent(token)}`));
  }

  async completeTeacherInvite(token: string, data: {
    firstName: string; lastName: string; phone: string;
    password: string; subject: string; specialization?: string; bio?: string;
    verificationToken: string;
  }): Promise<void> {
    await firstValueFrom(this.http.post(
      `/api/v1/teachers/invites/${encodeURIComponent(token)}/complete`, data,
    ));
  }

  async login(phone: string, password: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API}/login`, {
        phone,
        password,
      }),
    );
    this.setSession(response);
  }

  async restoreSession(): Promise<void> {
    this.removeLegacyClientToken();
    try {
      const response = await firstValueFrom(this.http.get<AuthResponse>(`${API}/me`));
      this.setSession(response);
    } catch {
      this.session.set(null);
    }
  }

  async resetPassword(
    phone: string,
    newPassword: string,
    verificationToken: string,
  ): Promise<void> {
    await firstValueFrom(
      this.http.post<void>(`${API}/reset-password`, {
        phone,
        newPassword,
        verificationToken,
      }),
    );
  }

  async logout(): Promise<void> {
    this.session.set(null);
    this.removeLegacyClientToken();
    try {
      await firstValueFrom(this.http.post<void>(`${API}/logout`, {}));
    } catch {
      // Local state is cleared even if the server cannot be reached.
    }
  }

  private setSession(response: AuthResponse): void {
    const displayYears: Record<string, string> = {
      PREP_1: '1st Prep',
      PREP_2: '2nd Prep',
      PREP_3: '3rd Prep',
      SEC_1: '1st Secondary',
      SEC_2: '2nd Secondary',
      SEC_3: '3rd Secondary',
    };
    this.session.set({
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      phone: response.phone,
      year: displayYears[response.year ?? ''] ?? response.year ?? '',
      role: response.role,
    });
  }

  private removeLegacyClientToken(): void {
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
}
