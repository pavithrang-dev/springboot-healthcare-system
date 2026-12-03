import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

import { LoginRequest, LoginResponse, Role, SessionUser } from './auth.models';
import { toSessionUser } from './jwt';

// sessionStorage (not localStorage): cleared when the tab closes, which suits shared
// hospital workstations. Still readable by injected scripts — see README for the BFF/HttpOnly-cookie upgrade path.
const TOKEN_KEY = 'hc.accessToken';

export type LogoutReason = 'expired' | 'signed-out';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly token = signal<string | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly user = computed<SessionUser | null>(() => toSessionUser(this.token()));
  readonly isAuthenticated = computed(() => this.user() !== null);

  constructor() {
    this.restoreSession();
  }

  login(credentials: LoginRequest): Observable<SessionUser> {
    return this.http.post<LoginResponse>('/api/auth/login', credentials).pipe(
      map(({ token }) => {
        const user = toSessionUser(token);
        if (!user) {
          throw new Error('The server returned an unusable token');
        }
        this.setToken(token);
        return user;
      }),
    );
  }

  logout(reason: LogoutReason = 'signed-out', returnUrl?: string): void {
    this.setToken(null);
    const queryParams: Record<string, string> = { reason };
    if (returnUrl && returnUrl !== '/login') {
      queryParams['returnUrl'] = returnUrl;
    }
    void this.router.navigate(['/login'], { queryParams });
  }

  /** Current token, or null once it has expired (avoids sending a request we know will 401). */
  accessToken(): string | null {
    return this.user() && this.user()!.expiresAt > Date.now() ? this.token() : null;
  }

  hasAnyRole(...roles: Role[]): boolean {
    const user = this.user();
    return !!user && roles.includes(user.role);
  }

  /** Landing page per role — each role only sees the screen its API permissions allow. */
  homeRoute(): string {
    switch (this.user()?.role) {
      case 'RECEPTIONIST':
        return '/patients/register';
      case 'DOCTOR':
      case 'ADMIN':
        return '/patients';
      default:
        return '/login';
    }
  }

  private restoreSession(): void {
    const stored = sessionStorage.getItem(TOKEN_KEY);
    if (stored && toSessionUser(stored)) {
      this.setToken(stored);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  private setToken(token: string | null): void {
    clearTimeout(this.expiryTimer);
    this.token.set(token);
    if (!token) {
      sessionStorage.removeItem(TOKEN_KEY);
      return;
    }
    sessionStorage.setItem(TOKEN_KEY, token);
    const user = this.user();
    if (user) {
      // Proactive logout at "exp" so the user isn't left on a screen whose next click will 401.
      this.expiryTimer = setTimeout(
        () => this.logout('expired', this.router.url),
        user.expiresAt - Date.now(),
      );
    }
  }
}
