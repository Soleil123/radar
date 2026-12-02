// Types et constantes partagés serveur / navigateur (aucun secret ici).

export const STATUTS = ["Idée", "En cours", "Livré", "Rejeté"] as const;
export type Statut = (typeof STATUTS)[number];

export const DOMAINES = [
  "Relation adhérent",
  "Prestations",
  "Tarification",
  "Marketing",
  "RH",
  "Fonctions support",
  "Conformité",
  "Juridique",
  "Data",
  "DSI",
] as const;

export const TRAITEMENTS = ["À traiter", "Traité"] as const;

export type Fiche = {
  recId: string; // ID interne Airtable (rec...)
  id: string; // ID métier (CU-001)
  titre: string;
  description: string;
  domaine: string;
  statut: string;
  risque: string;
  justification: string;
  doublonDe: string;
  objectif: string;
  donnees: string;
  beneficiaires: string;
  score: number | null;
  traitement: string;
  creeLe: string;
};

export type NiveauRisque = "minimal" | "limite" | "haut" | "inacceptable" | "inconnu";

/** Classe le texte libre de `risque_ia_act_pressenti` en niveau affichable. */
export function niveauRisque(r: string): NiveauRisque {
  const s = (r || "").toLowerCase();
  if (!s) return "inconnu";
  if (s.includes("inacceptable")) return "inacceptable";
  if (s.includes("haut")) return "haut";
  if (s.includes("limit")) return "limite";
  if (s.includes("minimal")) return "minimal";
  return "inconnu";
}
