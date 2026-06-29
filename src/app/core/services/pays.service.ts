import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PaysInfo {
  code: string;
  url: string;
  disponible: boolean;
}

@Injectable({ providedIn: 'root' })
export class PaysService {
  private http = inject(HttpClient);

  lister(): Observable<PaysInfo[]> {
    return this.http.get<PaysInfo[]>(`${environment.apiUrl}/api/pays`);
  }
}
