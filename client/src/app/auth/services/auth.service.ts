import { Injectable, computed, signal } from '@angular/core';

export interface AuthUser {
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
}

export interface SignupData extends AuthUser {
  password: string;
}

const SESSION_KEY = 'e-learning.session';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly accounts: SignupData[] = [];
  private readonly session = signal<AuthUser | null>(this.readSession());

  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => this.session() !== null);

  login(phone: string, password: string): boolean {
    const account = this.accounts.find(
      (item) => item.phone === phone && item.password === password,
    );

    if (!account) return false;

    this.setSession(account);

    return true;
  }

  signup(data: SignupData): boolean {
    if (this.accounts.some((item) => item.phone === data.phone)) return false;

    this.accounts.push(data);
    this.setSession(data);

    return true;
  }

  logout(): void {
    this.session.set(null);
    localStorage.removeItem(SESSION_KEY);
  }

  private setSession(user: AuthUser): void {
    const { firstName, lastName, phone, year } = user;

    this.session.set({ firstName, lastName, phone, year });
    localStorage.setItem(SESSION_KEY, JSON.stringify({ firstName, lastName, phone, year }));
  }

  private readSession(): AuthUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);

      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
