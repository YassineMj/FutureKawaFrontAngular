import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TokenService } from './token.service';
import { AuthUser, JwtPayload, LoginRequest, LoginResponse, Role } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private tokens = inject(TokenService);
  private router = inject(Router);

  // Utilisateur courant, exposé en signal (toute l'UI réagit automatiquement).
  private readonly _user = signal<AuthUser | null>(this.decodeUser(this.tokens.getAccessToken()));
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);

  /** Connexion : récupère les jetons et met à jour l'utilisateur courant. */
  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials).pipe(
      tap(res => {
        this.tokens.setTokens(res.accessToken, res.refreshToken);
        this._user.set(this.decodeUser(res.accessToken));
      })
    );
  }

  /** Rafraîchit l'access token à partir du refresh token (rotation côté serveur). */
  refresh(): Observable<LoginResponse> {
    const refreshToken = this.tokens.getRefreshToken();
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      tap(res => {
        this.tokens.setTokens(res.accessToken, res.refreshToken);
        this._user.set(this.decodeUser(res.accessToken));
      })
    );
  }

  /** Déconnexion : prévient le serveur (best effort), nettoie, et redirige. */
  logout(): void {
    const refreshToken = this.tokens.getRefreshToken();
    this.http.post(`${environment.apiUrl}/auth/logout`, { refreshToken }).subscribe({
      next: () => {},
      error: () => {},
    });
    this.tokens.clear();
    this._user.set(null);
    this.router.navigate(['/connexion']);
  }

  /** Vrai si l'utilisateur possède au moins un des rôles demandés. */
  hasRole(...roles: Role[]): boolean {
    const u = this._user();
    return !!u && u.roles.some(r => roles.includes(r));
  }

  // --- Décodage du JWT (pas de vérification de signature côté client : le
  // back-end reste le seul garant ; ici on lit juste les infos d'affichage) ---
  private decodeUser(token: string | null): AuthUser | null {
    if (!token) return null;
    try {
      const p = this.decodeJwt(token);
      return { id: p.sub, email: p.email, roles: p.roles, pays: p.pays };
    } catch {
      return null;
    }
  }

  private decodeJwt(token: string): JwtPayload {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json) as JwtPayload;
  }
}
