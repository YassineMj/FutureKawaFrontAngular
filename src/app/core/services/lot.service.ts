import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreerLotRequest, Lot } from '../models/lot.models';

@Injectable({ providedIn: 'root' })
export class LotService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  lister(code: string): Observable<Lot[]> {
    return this.http.get<Lot[]>(`${this.base}/api/pays/${code}/lots`);
  }

  creer(code: string, body: CreerLotRequest): Observable<Lot> {
    return this.http.post<Lot>(`${this.base}/api/pays/${code}/lots`, body);
  }
}
