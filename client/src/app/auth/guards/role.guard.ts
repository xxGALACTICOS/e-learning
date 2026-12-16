import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthUser, AuthService, UserRole } from '../services/auth.service';

async function guardWithRole(
  returnUrl: string,
  requiredRole: UserRole | null,
): Promise<boolean | ReturnType<Router['createUrlTree']>> {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.verifySession();

  if (!user) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
  }
  if (requiredRole && user.role !== requiredRole) {
    return router.createUrlTree([auth.homeFor(user.role)]);
  }
  return true;
}

/** Requires any server-confirmed session. */
export const authGuard: CanActivateFn = (_route, state) =>
  guardWithRole(state.url, null);

/** Requires an ADMIN session. */
export const adminGuard: CanActivateFn = (_route, state) =>
  guardWithRole(state.url, 'ADMIN');

/** Requires a TEACHER (instructor) session. */
export const instructorGuard: CanActivateFn = (_route, state) =>
  guardWithRole(state.url, 'TEACHER');

/** Requires a server-confirmed STUDENT session. */
export const verifiedStudentGuard: CanActivateFn = (_route, state) =>
  guardWithRole(state.url, 'STUDENT');

export type { AuthUser };
