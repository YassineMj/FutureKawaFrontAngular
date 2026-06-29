// Types alignés EXACTEMENT sur le back-end (UtilisateurDto, CreerUtilisateurRequest).

export interface Utilisateur {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  pays: string | null;            // null = compte global (super admin)
  actif: boolean;
  derniereConnexion: string | null;  // ISO 8601 ou null
  roles: string[];
}

export interface CreerUtilisateurRequest {
  email: string;
  motDePasse: string;
  nom: string;
  prenom: string;
  pays: string | null;
  role: string;
}

export interface ChangerRoleRequest {
  role: string;
}

// Rôles disponibles (d'après CreerUtilisateurRequest du back-end).
export const ROLES = ['SUPER_ADMIN', 'ADMIN_PAYS', 'OPERATEUR', 'LECTEUR'] as const;
export type RoleCode = (typeof ROLES)[number];
