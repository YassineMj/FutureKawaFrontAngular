import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditEntry } from '../models/audit.models';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private http = inject(HttpClient);

  consulter(): Observable<AuditEntry[]> {
    return this.http.get<AuditEntry[]>(`${environment.apiUrl}/audit`);
  }
}
