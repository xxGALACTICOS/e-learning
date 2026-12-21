import { InjectionToken, inject, isDevMode } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const DEV_ROUTES_ENABLED = new InjectionToken<boolean>('DEV_ROUTES_ENABLED', {
  providedIn: 'root',
  factory: () => isDevMode(),
});

export const devOnlyGuard: CanActivateFn = () => {
  if (inject(DEV_ROUTES_ENABLED)) {
    return true;
  }
  return inject(Router).createUrlTree(['/']);
};
