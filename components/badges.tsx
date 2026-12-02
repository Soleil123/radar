import { niveauRisque } from "@/lib/types";

const RISQUE: Record<string, { cls: string; label?: string }> = {
  minimal: { cls: "ready" },
  limite: { cls: "draft" },
  haut: { cls: "danger" },
  inacceptable: { cls: "stop" },
  inconnu: { cls: "neutral", label: "IA Act à qualifier" },
};

export function RisqueBadge({ risque }: { risque: string }) {
  const n = niveauRisque(risque);
  const r = RISQUE[n];
  return (
    <span className={`badge ${r.cls}`} title="Pré-classement IA Act indicatif, à valider par la conformité">
      {r.label || risque}
    </span>
  );
}

const STATUT: Record<string, string> = {
  "Idée": "neutral",
  "En cours": "pending",
  "Livré": "ready",
  "Rejeté": "danger",
};

export function StatutBadge({ statut }: { statut: string }) {
  return <span className={`badge ${STATUT[statut] || "neutral"}`}>{statut}</span>;
}

export function DoublonBadge({ doublonDe }: { doublonDe: string }) {
  if (!doublonDe) return null;
  return <span className="badge pending" title="Doublon probable">≈ {doublonDe}</span>;
}
