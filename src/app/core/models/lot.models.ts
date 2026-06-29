// Aligné sur LotDto renvoyé par le central (avec le champ "pays" ajouté).
export interface Lot {
  id: number;
  reference: string;
  exploitationId: number;
  entrepotId: number;
  entrepotNom: string;
  dateStockage: string;        // ISO 8601
  statut: string;              // CONFORME | PERIME ...
  joursEnStock: number;
  caracteristiquesQualite: string | null;
  pays: string;
}

export interface CreerLotRequest {
  reference: string;
  exploitationId: number;
  entrepotId: number;
  caracteristiquesQualite?: string | null;
}

export const SEUIL_PEREMPTION_JOURS = 365;
