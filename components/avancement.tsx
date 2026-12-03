import { etapes, type Fiche } from "@/lib/types";

/** Étapes d'avancement d'une fiche : liste ordonnée, état donné en texte (pas seulement par la couleur). */
export function Avancement({ fiche }: { fiche: Pick<Fiche, "statut" | "traitement"> }) {
  const e = etapes(fiche);
  return (
    <ol className="avancement" aria-label="Avancement de l’idée">
      {e.map((s, i) => (
        <li key={i} className={s.faite ? "faite" : ""}>
          <span aria-hidden="true">{s.faite ? "✓" : i + 1}</span>
          {s.label}
          <span className="sr-only">{s.faite ? " (étape franchie)" : " (à venir)"}</span>
        </li>
      ))}
    </ol>
  );
}
