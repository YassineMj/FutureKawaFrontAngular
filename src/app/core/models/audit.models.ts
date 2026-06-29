// Aligné sur AuditDto du back-end.
export interface AuditEntry {
  id: number;
  auteurId: number | null;
  action: string;        // ex. USER_CREATE, USER_DESACTIVER, USER_CHANGER_ROLE...
  ressource: string;
  paysCible: string | null;
  horodatage: string;    // ISO 8601
  resultat: string;      // OK / REFUSE
}
