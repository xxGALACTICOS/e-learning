import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { StudentApiService } from '../../profile/services/student-api.service';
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

function courseIdFromRoute(route: ActivatedRouteSnapshot): string | null {
  return (
    route.paramMap.get('courseID') ??
    route.paramMap.get('courseId') ??
    route.queryParamMap.get('courseId') ??
    route.queryParamMap.get('courseID') ??
    null
  );
}

/**
 * Requires a server-confirmed STUDENT session that is enrolled in the target
 * course. Guests are sent to login; enrolled-less students are sent back to
 * the public course page to unlock it.
 */
export const enrolledStudentGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const studentApi = inject(StudentApiService);
  const user = await auth.verifySession();

  if (!user) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  if (user.role !== 'STUDENT') {
    return router.createUrlTree([auth.homeFor(user.role)]);
  }

  const courseId = courseIdFromRoute(route);
  if (!courseId) return true;

  try {
    const enrollments = await studentApi.listEnrollments();
    if (enrollments.some((entry) => entry.courseId === courseId)) return true;
  } catch {
    // If enrollment cannot be verified, fall through to the course unlock flow.
  }

  return router.createUrlTree(['/course', courseId], {
    queryParams: { unlock: '1' },
  });
};
