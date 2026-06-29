import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DemarrerCapteurRequest, DemarrerSimulationRequest, EtatSimulation } from '../models/simulation.models';

// Appelle le simulateur-web (:8050) via le préfixe proxy "/sim".
@Injectable({ providedIn: 'root' })
export class SimulationService {
  private http = inject(HttpClient);
  private base = '/sim';

  // --- Capteur physique ---
  demarrerCapteur(body: DemarrerCapteurRequest): Observable<any> {
    return this.http.post(`${this.base}/api/capteur/demarrer`, body);
  }
  arreterCapteur(deviceId: string): Observable<any> {
    return this.http.post(`${this.base}/api/capteur/arreter/${deviceId}`, {});
  }
  effacerConfig(deviceId: string): Observable<any> {
    return this.http.post(`${this.base}/api/capteur/effacer-config/${deviceId}`, {});
  }

  // --- Simulation (mesures générées) ---
  demarrerSimulation(body: DemarrerSimulationRequest): Observable<any> {
    return this.http.post(`${this.base}/api/simulation/demarrer`, body);
  }
  arreterSimulation(capteurId: string): Observable<any> {
    return this.http.post(`${this.base}/api/simulation/arreter/${capteurId}`, {});
  }
  etat(): Observable<EtatSimulation[]> {
    return this.http.get<EtatSimulation[]>(`${this.base}/api/simulation/etat`);
  }
}
