import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface AuthUser {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
  role: UserRole;
}
export interface SignupData extends Omit<AuthUser, 'id' | 'role'> {
  password: string;
}
export interface AuthResponse {
  token: string;
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string | null;
  role: UserRole;
}
export interface SessionUserResponse {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string | null;
  role: UserRole;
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
const VERIFY_TTL_MS = 5 * 60 * 1000;
const VALID_ROLES: UserRole[] = ['ADMIN', 'TEACHER', 'STUDENT'];

const GRADE_VALUES: Record<string, string> = {
  '1st Prep': 'PREP_1',
  '2nd Prep': 'PREP_2',
  '3rd Prep': 'PREP_3',
  '1st Secondary': 'SEC_1',
  '2nd Secondary': 'SEC_2',
  '3rd Secondary': 'SEC_3',
};

const DISPLAY_YEARS: Record<string, string> = {
  PREP_1: '1st Prep',
  PREP_2: '2nd Prep',
  PREP_3: '3rd Prep',
  SEC_1: '1st Secondary',
  SEC_2: '2nd Secondary',
  SEC_3: '3rd Secondary',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthUser | null>(this.readSession());
  private readonly serverVerified = signal(false);
  private verifiedAt = 0;

  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);
  /** True only when the current session has been confirmed by the server. */
  readonly isVerified = computed(() => this.serverVerified() && this.session() !== null);
  readonly role = computed<UserRole | null>(() => this.session()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly isInstructor = computed(() => this.role() === 'TEACHER');
  readonly isStudent = computed(() => this.role() === 'STUDENT');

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
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API}/register`, {
        ...data,
        year: GRADE_VALUES[data.year] ?? data.year,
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
    this.verifiedAt = Date.now();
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

  /**
   * Clears the local session and asks the backend to clear the HttpOnly auth
   * cookie (`POST /api/auth/logout`).
   */
  logout(): void {
    void firstValueFrom(this.http.post<void>(`${API}/logout`, null)).catch(() => undefined);
    this.session.set(null);
    this.serverVerified.set(false);
    this.verifiedAt = 0;
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  homeFor(role: UserRole | null): string {
    switch (role) {
      case 'ADMIN':
        return '/admin';
      case 'TEACHER':
        return '/instructor-portal';
      default:
        return '/';
    }
  }

  /**
   * Confirms the stored session against the server (`GET /api/auth/me`) and
   * refreshes the cached user/role. Results are cached briefly to avoid a
   * network round-trip for every guarded navigation.
   */
  /** Updates the cached session user after a successful profile edit. */
  updateSession(patch: Partial<Pick<AuthUser, 'firstName' | 'lastName' | 'phone' | 'year'>>): void {
    const current = this.session();
    if (!current) return;
    const updated: AuthUser = { ...current, ...patch };
    this.session.set(updated);
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
  }

  async verifySession(): Promise<AuthUser | null> {
    const current = this.session();
    if (!current) return null;
    if (Date.now() - this.verifiedAt < VERIFY_TTL_MS) return current;

    try {
      const response = await firstValueFrom(this.http.get<SessionUserResponse>(`${API}/me`));
      const user = this.toUser(response);
      this.session.set(user);
      this.serverVerified.set(true);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      this.verifiedAt = Date.now();
      return user;
    } catch {
      this.logout();
      return null;
    }
  }

  private setSession(response: AuthResponse): void {
    const user = this.toUser(response);
    this.session.set(user);
    this.serverVerified.set(true);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    localStorage.setItem(TOKEN_KEY, response.token);
  }

  private toUser(response: AuthResponse | SessionUserResponse): AuthUser {
    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      phone: response.phone,
      year: DISPLAY_YEARS[response.year ?? ''] ?? response.year ?? '',
      role: response.role,
    };
  }

  private readSession(): AuthUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw || !localStorage.getItem(TOKEN_KEY)) return null;
      const parsed = JSON.parse(raw) as Partial<AuthUser>;
      // Legacy sessions without a valid role are discarded; users must log in again.
      if (!parsed || !VALID_ROLES.includes(parsed.role as UserRole)) return null;
      return parsed as AuthUser;
    } catch {
      return null;
    }
  }
}
