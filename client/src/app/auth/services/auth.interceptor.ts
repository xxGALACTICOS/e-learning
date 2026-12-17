import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const AUTH_ENDPOINT_PREFIXES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/reset-password',
  '/api/auth/otp/',
  '/api/auth/me',
];

function isAuthEndpoint(url: string): boolean {
  return AUTH_ENDPOINT_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function isProtectedRoute(url: string): boolean {
  const path = url.split('?')[0].split('#')[0];
  return (
    path === '/profile' ||
    path.startsWith('/profile/') ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/instructor-portal' ||
    path.startsWith('/instructor-portal/') ||
    path === '/quiz' ||
    path.startsWith('/quiz/') ||
    /^\/course\/[^/]+\/(lesson|lecture)\//.test(path)
  );
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  const auth = inject(AuthService);
  const router = inject(Router, { optional: true });

  // The API authenticates with its HttpOnly access_token cookie.
  // Never read or attach a JWT from browser storage.
  return next(request.clone({ withCredentials: true })).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isAuthEndpoint(request.url) &&
        auth.isLoggedIn()
      ) {
        auth.clearSession();
        const currentUrl = router?.url ?? '';
        if (router && currentUrl && !currentUrl.startsWith('/login') && isProtectedRoute(currentUrl)) {
          void router.navigate(['/login'], { queryParams: { returnUrl: currentUrl } });
        }
      }
      return throwError(() => error);
    }),
  );
};
