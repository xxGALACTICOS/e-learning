import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  // The API authenticates with its HttpOnly access_token cookie.
  // Never read or attach a JWT from browser storage.
  return next(request.clone({ withCredentials: true }));
};
