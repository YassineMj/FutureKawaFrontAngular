// Champs alignés sur GET /api/pays/{code}/entrepots/{id}/mesures.

export interface Mesure {
  id: number;
  entrepotId: number;
  temperature: number;
  humidite: number;
  mesureAt: string;   // ISO 8601
  pays: string;
}
