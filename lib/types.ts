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
  porteurId: string;
  porteurEmail: string;
  prd: string;
  mesureValeur: string;
  northStar: string;
};

/** Étapes d'avancement affichées au porteur. */
export function etapes(f: Pick<Fiche, "statut" | "traitement">) {
  const qualifiee = f.traitement === "Traité";
  const rejetee = f.statut === "Rejeté";
  return [
    { label: "Déposée", faite: true },
    { label: "Qualifiée (doublons, IA Act)", faite: qualifiee || ["En cours", "Livré", "Rejeté"].includes(f.statut) },
    { label: rejetee ? "Rejetée" : "En cours", faite: ["En cours", "Livré"].includes(f.statut) || rejetee },
    { label: "Livrée", faite: f.statut === "Livré" },
  ].slice(0, rejetee ? 3 : 4);
}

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
