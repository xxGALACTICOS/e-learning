import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface AuthUser {
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
}
export interface SignupData extends AuthUser {
  password: string;
}
export interface AuthResponse {
  token: string;
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string | null;
  role: string;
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
const SESSION_KEY = 'e-learning.session';
const TOKEN_KEY = 'e-learning.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthUser | null>(this.readSession());
  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);

  async sendOtp(phone: string, purpose: 'SIGNUP' | 'PASSWORD_RESET'): Promise<OtpSendResponse> {
    return firstValueFrom(this.http.post<OtpSendResponse>(`${API}/otp/send`, { phone, purpose }));
  }

  async verifyOtp(
    phone: string,
    code: string,
    purpose: 'SIGNUP' | 'PASSWORD_RESET',
  ): Promise<OtpVerifyResponse> {
    return firstValueFrom(
      this.http.post<OtpVerifyResponse>(`${API}/otp/verify`, { phone, code, purpose }),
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

  async login(phone: string, password: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API}/login`, {
        identifier: phone,
        password,
      }),
    );
    this.setSession(response);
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

  logout(): void {
    this.session.set(null);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(TOKEN_KEY);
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
    const user: AuthUser = {
      firstName: response.firstName,
      lastName: response.lastName,
      phone: response.phone,
      year: displayYears[response.year ?? ''] ?? response.year ?? '',
    };
    this.session.set(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    localStorage.setItem(TOKEN_KEY, response.token);
  }

  private readSession(): AuthUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw && localStorage.getItem(TOKEN_KEY) ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
