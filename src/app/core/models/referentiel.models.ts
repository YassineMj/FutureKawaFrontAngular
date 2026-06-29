// Champs alignés sur les réponses réelles du back-end central.

export interface Exploitation {
  id: number;
  nom: string;
  pays: string;
}

export interface Entrepot {
  id: number;
  nom: string;
  localisation: string | null;
  exploitationId: number;
  pays: string;
}

export interface Capteur {
  id: number;
  identifiantMqtt: string;
  entrepotId: number;
  pays: string;
}
