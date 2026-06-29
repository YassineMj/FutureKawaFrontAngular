import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Mesure } from '../models/mesure.models';

@Injectable({ providedIn: 'root' })
export class MesureService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  lister(code: string, entrepotId: number): Observable<Mesure[]> {
    return this.http.get<Mesure[]>(
      `${this.base}/api/pays/${code}/entrepots/${entrepotId}/mesures`);
  }
}
