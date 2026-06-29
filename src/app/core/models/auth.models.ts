// Types liés à l'authentification, alignés sur le back-end FutureKawa.

export type Role = 'SUPER_ADMIN' | 'ADMIN_PAYS' | 'OPERATEUR' | 'LECTEUR';

export interface LoginRequest {
  email: string;
  motDePasse: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  type: string;
}

// Contenu (payload) du JWT émis par le back-end.
export interface JwtPayload {
  sub: string;       // identifiant de l'utilisateur
  email: string;
  roles: Role[];
  pays: string;      // '*' pour le SUPER_ADMIN, sinon le code pays
  iat: number;
  exp: number;       // expiration (secondes epoch)
}

// Utilisateur courant, dérivé du JWT.
export interface AuthUser {
  id: string;
  email: string;
  roles: Role[];
  pays: string;
}
