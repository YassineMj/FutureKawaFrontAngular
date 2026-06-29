import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from '../models/auth.models';

// Garde "bon rôle ?" : lit les rôles autorisés dans data.roles de la route.
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const roles = (route.data?.['roles'] as Role[] | undefined) ?? [];
  if (roles.length === 0 || auth.hasRole(...roles)) {
    return true;
  }
  router.navigate(['/']);   // connecté mais pas autorisé -> accueil
  return false;
};
