// Champs alignés sur la réponse réelle de GET /api/pays/{code}/alertes.

export interface Alerte {
  id: number;
  type: string;                 // ex. PEREMPTION, TEMPERATURE, HUMIDITE...
  statut: string;               // ACTIVE | ACQUITTEE | RESOLUE
  entrepotId: number;
  lotId: number | null;
  lotReference: string | null;
  message: string;
  valeurTemperature: number | null;
  valeurHumidite: number | null;
  declencheeAt: string;
  emailEnvoye: boolean;
  nbNotifications: number;
  acquitteeAt: string | null;
  resolueAt: string | null;
  modeResolution: string | null;
  pays: string;
}
