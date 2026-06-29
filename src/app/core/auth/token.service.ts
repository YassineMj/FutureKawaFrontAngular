import { Injectable } from '@angular/core';

// Stockage des jetons. localStorage = simple et persistant au rafraîchissement.
// (Choix assumé pour un projet pédagogique ; à documenter côté sécurité.)
const ACCESS_KEY = 'fk_access_token';
const REFRESH_KEY = 'fk_refresh_token';

@Injectable({ providedIn: 'root' })
export class TokenService {
  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  setTokens(access: string, refresh: string): void {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  }

  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
}
