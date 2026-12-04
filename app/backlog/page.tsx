import Link from "next/link";
import { listFiches } from "@/lib/airtable";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Backlog" };
import { DOMAINES, STATUTS, niveauRisque } from "@/lib/types";
import { RisqueBadge, StatutBadge, DoublonBadge } from "@/components/badges";
import { Flash } from "@/components/flash";
import { actionGroupeeAction } from "@/app/actions";
import { BarreSelection, ToutSelectionner } from "@/components/selection-backlog";

type SP = Promise<{
  q?: string; domaine?: string; statut?: string; risque?: string; traitement?: string; doublons?: string; prd?: string;
  ok?: string; warn?: string; error?: string;
}>;

const RISQUES = [
  { v: "minimal", l: "Minimal" },
  { v: "limite", l: "Limité (transparence)" },
  { v: "haut", l: "Haut risque / inacceptable" },
  { v: "inconnu", l: "À qualifier" },
];

export default async function Backlog({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const toutes = await listFiches();
  const q = (sp.q || "").trim().toLowerCase();

  const fiches = toutes.filter((f) => {
    if (q && !`${f.id} ${f.titre} ${f.description}`.toLowerCase().includes(q)) return false;
    if (sp.domaine && f.domaine !== sp.domaine) return false;
    if (sp.statut && f.statut !== sp.statut) return false;
    if (sp.traitement && (f.traitement || "À traiter") !== sp.traitement) return false;
    if (sp.doublons && !f.doublonDe) return false;
    if (sp.prd && !f.prd) return false;
    if (sp.risque) {
      const n = niveauRisque(f.risque);
      if (sp.risque === "haut" ? !["haut", "inacceptable"].includes(n) : n !== sp.risque) return false;
    }
    return true;
  });
  const filtre = Boolean(q || sp.domaine || sp.statut || sp.risque || sp.traitement || sp.doublons || sp.prd);
  const filtres = new URLSearchParams(
    Object.entries({ q: sp.q, domaine: sp.domaine, statut: sp.statut, risque: sp.risque, traitement: sp.traitement, doublons: sp.doublons, prd: sp.prd })
      .filter(([, v]) => v) as [string, string][],
  ).toString();

  return (
    <section className="first">
      <p className="eyebrow">Pilote du portefeuille</p>
      <div className="actions" style={{ justifyContent: "space-between" }}>
        <h1>Backlog</h1>
        <div className="actions">
          <Link className="button" href="/idees/nouvelle">+ Proposer une idée</Link>
          <Link className="button secondaire" href="/import">Importer un CSV</Link>
        </div>
      </div>
      <Flash ok={sp.ok} warn={sp.warn} error={sp.error} />

      <form className="commandes" method="get" role="search" aria-label="Filtrer le Backlog">
        <label>Recherche <input name="q" defaultValue={sp.q} placeholder="ID, titre, description" /></label>
        <label>Domaine
          <select name="domaine" defaultValue={sp.domaine || ""}>
            <option value="">Tous</option>{DOMAINES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>Statut
          <select name="statut" defaultValue={sp.statut || ""}>
            <option value="">Tous</option>{STATUTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>IA Act
          <select name="risque" defaultValue={sp.risque || ""}>
            <option value="">Tous</option>{RISQUES.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
          </select>
        </label>
        <label>Traitement
          <select name="traitement" defaultValue={sp.traitement || ""}>
            <option value="">Tous</option><option>À traiter</option><option>Traité</option>
          </select>
        </label>
        <label className="case">
          <input type="checkbox" name="doublons" value="1" defaultChecked={Boolean(sp.doublons)} /> Doublons seulement
        </label>
        <label className="case">
          <input type="checkbox" name="prd" value="1" defaultChecked={Boolean(sp.prd)} /> Avec PRD seulement
        </label>
        <button type="submit">Filtrer</button>
        {filtre && <Link href="/backlog">Effacer</Link>}
      </form>

      <p className="muted" aria-live="polite">{fiches.length} fiche(s) sur {toutes.length}</p>

      {fiches.length === 0 ? (
        <p className="note">Aucune fiche ne correspond à ces critères.</p>
      ) : (
        <form action={actionGroupeeAction} aria-label="Actions groupées sur les fiches">
        <input type="hidden" name="filtres" value={filtres} />
        <BarreSelection statuts={STATUTS} />
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Fiches du Backlog filtrées ({fiches.length})</caption>
            <thead>
              <tr>
                <th scope="col" className="col-case"><ToutSelectionner /></th>
                <th scope="col">ID</th><th scope="col">Titre</th><th scope="col">Domaine</th>
                <th scope="col">Statut</th><th scope="col">IA Act (indicatif)</th><th scope="col">Doublon</th><th scope="col">PRD</th>
              </tr>
            </thead>
            <tbody>
              {fiches.map((f) => (
                <tr key={f.recId}>
                  <td className="col-case">
                    <input type="checkbox" name="ids" value={f.recId} aria-label={`Sélectionner ${f.id || ""} ${f.titre}`.trim()} />
                  </td>
                  <th scope="row"><Link href={`/fiches/${f.recId}`}>{f.id || "—"}</Link></th>
                  <td>
                    <Link href={`/fiches/${f.recId}`}>{f.titre || "(sans titre)"}</Link>
                    {f.traitement !== "Traité" && <span className="muted"> · à traiter</span>}
                  </td>
                  <td>{f.domaine}</td>
                  <td><StatutBadge statut={f.statut} /></td>
                  <td><RisqueBadge risque={f.risque} /></td>
                  <td><DoublonBadge doublonDe={f.doublonDe} /></td>
                  <td>{f.prd ? "Oui" : <span className="muted">Non</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </form>
      )}
    </section>
  );
}
