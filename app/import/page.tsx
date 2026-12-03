import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Import CSV" };
import { STATUTS } from "@/lib/types";
import { CsvImporter } from "@/components/csv-importer";

export default async function ImportPage() {
  await requireAdmin();
  return (
    <section className="first">
      <p className="eyebrow">Pilote du portefeuille</p>
      <h1>Importer des fiches (CSV)</h1>
      <p className="lead">Chargez plusieurs idées d’un coup, par exemple le jeu de cas fictifs.</p>
      <details open>
        <summary>Format attendu</summary>
        <p>
          Ligne d’en-tête avec les colonnes <code>id</code>, <code>titre</code>, <code>description</code>,{" "}
          <code>domaine</code>, <code>statut</code>, <code>risque_ia_act_pressenti</code>, <code>doublon_de</code>.
          Seuls <code>titre</code>, <code>description</code> et <code>domaine</code> sont obligatoires. Séparateur{" "}
          <code>,</code> ou <code>;</code>.
        </p>
        <ul className="muted">
          <li>Statuts acceptés : {STATUTS.join(", ")} (Idée par défaut).</li>
          <li>Sans <code>id</code>, la fiche reçoit le prochain numéro libre (CU-031…).</li>
          <li>Une ligne dont l’<code>id</code> existe déjà dans le Backlog est ignorée : réimporter le même fichier ne crée pas de doublon.</li>
          <li>Les fiches importées sont « À traiter » : lancez la qualification IA depuis chaque fiche.</li>
        </ul>
      </details>
      <CsvImporter />
    </section>
  );
}
