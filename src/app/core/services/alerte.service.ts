import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Alerte } from '../models/alerte.models';

@Injectable({ providedIn: 'root' })
export class AlerteService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  lister(code: string): Observable<Alerte[]> {
    return this.http.get<Alerte[]>(`${this.base}/api/pays/${code}/alertes`);
  }

  acquitter(code: string, id: number): Observable<Alerte> {
    return this.http.patch<Alerte>(`${this.base}/api/pays/${code}/alertes/${id}/acquitter`, {});
  }

  resoudre(code: string, id: number): Observable<Alerte> {
    return this.http.patch<Alerte>(`${this.base}/api/pays/${code}/alertes/${id}/resoudre`, {});
  }
}
