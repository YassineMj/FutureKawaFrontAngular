import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Capteur, Entrepot, Exploitation } from '../models/referentiel.models';

@Injectable({ providedIn: 'root' })
export class ReferentielService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  exploitations(code: string): Observable<Exploitation[]> {
    return this.http.get<Exploitation[]>(`${this.base}/api/pays/${code}/exploitations`);
  }

  entrepots(code: string, exploitationId: number): Observable<Entrepot[]> {
    return this.http.get<Entrepot[]>(
      `${this.base}/api/pays/${code}/exploitations/${exploitationId}/entrepots`);
  }

  capteurs(code: string, entrepotId: number): Observable<Capteur[]> {
    return this.http.get<Capteur[]>(
      `${this.base}/api/pays/${code}/entrepots/${entrepotId}/capteurs`);
  }
}
