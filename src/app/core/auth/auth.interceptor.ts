import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { TokenService } from './token.service';
import { AuthService } from './auth.service';

// Intercepteur fonctionnel : ajoute le Bearer à chaque requête, et sur une
// réponse 401 (jeton expiré), tente un refresh puis rejoue la requête.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(TokenService);
  const auth = inject(AuthService);

  // On n'attache pas le token aux appels d'authentification eux-mêmes.
  const isAuthCall = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

  const access = tokens.getAccessToken();
  const authReq = access && !isAuthCall
    ? req.clone({ setHeaders: { Authorization: `Bearer ${access}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // 401 + un refresh token disponible -> on tente de rafraîchir.
      if (err.status === 401 && !isAuthCall && tokens.getRefreshToken()) {
        return auth.refresh().pipe(
          switchMap(() => {
            const newAccess = tokens.getAccessToken();
            const retried = req.clone({ setHeaders: { Authorization: `Bearer ${newAccess}` } });
            return next(retried);
          }),
          catchError(refreshErr => {
            // Le refresh a échoué -> déconnexion propre.
            auth.logout();
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => err);
    })
  );
};
