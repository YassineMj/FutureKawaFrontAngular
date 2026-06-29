// Contrats alignés sur le simulateur-web (app.py).

export interface DemarrerCapteurRequest {
  deviceId: string;
  pays: string;
  entrepotId: number;
  capteurId?: string | null;
  frequence: number;
  paysNom?: string;
  exploitationNom?: string;
  entrepotNom?: string;
  capteurNom?: string;
}

export interface DemarrerSimulationRequest {
  pays: string;
  entrepotId: number;
  capteurId: string;
  mode: string;        // 'normal' | 'anomalie'
  frequence: number;
}

export interface MesureSim {
  temperature: number;
  humidite: number;
  timestamp: string;
  horsPlage: boolean;
  topic: string;
}

export interface EtatSimulation {
  capteurId: string;
  pays: string;
  entrepotId: number;
  mode: string;
  frequence: number;
  actif: boolean;
  compteur: number;
  dernier: MesureSim | null;
  erreur: string | null;
}
