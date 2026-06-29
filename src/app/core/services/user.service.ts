import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ChangerRoleRequest, CreerUtilisateurRequest, Utilisateur } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/users`;

  lister(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.base);
  }

  creer(req: CreerUtilisateurRequest): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.base, req);
  }

  activer(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.base}/${id}/activer`, {});
  }

  desactiver(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.base}/${id}/desactiver`, {});
  }

  changerRole(id: number, role: string): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.base}/${id}/role`, { role } as ChangerRoleRequest);
  }

  supprimer(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/${id}`);
  }
}
