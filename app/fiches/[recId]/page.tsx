import Link from "next/link";
import { notFound } from "next/navigation";
import { getFiche, listFiches } from "@/lib/airtable";
import { requireUser } from "@/lib/auth";
import { DOMAINES, STATUTS } from "@/lib/types";
import { qualificationConfiguree } from "@/lib/n8n";
import { modifierFicheAction, qualifierAction } from "@/app/actions";
import { RisqueBadge, StatutBadge } from "@/components/badges";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";

export const maxDuration = 60;

export default async function FichePage({
  params,
  searchParams,
}: {
  params: Promise<{ recId: string }>;
  searchParams: Promise<{ ok?: string; warn?: string; error?: string }>;
}) {
  const { recId } = await params;
  const sp = await searchParams;
  if (!/^rec[A-Za-z0-9]{14}$/.test(recId)) notFound();
  await requireUser();
  const f = await getFiche(recId);
  if (!f) notFound();

  // Le champ doublon_de contient l'ID métier (CU-xxx) ou l'ID Airtable du cas le plus proche
  let lienDoublon: { recId: string; label: string } | null = null;
  if (f.doublonDe) {
    const ref = f.doublonDe.split(/[\s,;]+/)[0];
    const toutes = await listFiches();
    const cible = toutes.find((x) => x.id === ref || x.recId === ref);
    if (cible) lienDoublon = { recId: cible.recId, label: `${cible.id} · ${cible.titre}` };
  }
  const ia = qualificationConfiguree();
  const champ = (v: string) => v || <span className="muted">Non renseigné : sera complété par la qualification IA.</span>;

  return (
    <section className="first">
      <Link href="/backlog">← Backlog</Link>
      <p className="eyebrow" style={{ marginTop: "1rem" }}>Fiche {f.id || "sans ID"} · {f.domaine}</p>
      <h1>{f.titre}</h1>
      <div className="actions">
        <StatutBadge statut={f.statut} />
        <RisqueBadge risque={f.risque} />
        <span className={`badge ${f.traitement === "Traité" ? "ready" : "neutral"}`}>{f.traitement || "À traiter"}</span>
      </div>
      <Flash {...sp} />

      <div className="fiche" style={{ marginTop: "1.5rem" }}>
        <div>
          <dl>
            <dt>Description</dt><dd>{f.description}</dd>
            <dt>Objectif</dt><dd>{champ(f.objectif)}</dd>
            <dt>Données concernées</dt><dd>{champ(f.donnees)}</dd>
            <dt>Bénéficiaires</dt><dd>{champ(f.beneficiaires)}</dd>
          </dl>

          <details>
            <summary>Modifier la fiche</summary>
            <form action={modifierFicheAction} className="formulaire" style={{ marginTop: "1rem" }}>
              <input type="hidden" name="recId" value={f.recId} />
              <label>Titre <input name="titre" defaultValue={f.titre} required minLength={3} maxLength={200} /></label>
              <label>Description <textarea name="description" defaultValue={f.description} required minLength={10} maxLength={5000} /></label>
              <label>Domaine
                <select name="domaine" defaultValue={f.domaine}>
                  {DOMAINES.map((d) => <option key={d}>{d}</option>)}
                  {!(DOMAINES as readonly string[]).includes(f.domaine) && <option>{f.domaine}</option>}
                </select>
              </label>
              <label>Statut
                <select name="statut" defaultValue={f.statut}>
                  {STATUTS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <div className="actions"><SubmitButton>Enregistrer</SubmitButton></div>
            </form>
          </details>
        </div>

        <aside className="panneau">
          <p className="eyebrow">Pré-classement IA Act</p>
          <p><RisqueBadge risque={f.risque} /></p>
          <p className="pre">{f.justification || <span className="muted">Pas encore de justification.</span>}</p>
          <p className="muted">Classement indicatif, à valider par la conformité. Il n’a pas valeur d’avis juridique.</p>

          <p className="eyebrow" style={{ marginTop: "1.4rem" }}>Doublon probable</p>
          {f.doublonDe ? (
            <p>
              {lienDoublon ? <Link href={`/fiches/${lienDoublon.recId}`}>{lienDoublon.label}</Link> : f.doublonDe}
              {f.score != null && <span className="muted"> · similarité {f.score.toFixed(2)}</span>}
            </p>
          ) : (
            <p className="muted">{f.traitement === "Traité" ? "Aucun cas proche au-dessus du seuil." : "Non vérifié."}</p>
          )}

          <form action={qualifierAction} style={{ marginTop: "1.4rem" }}>
            <input type="hidden" name="recId" value={f.recId} />
            <SubmitButton className={ia ? "" : "secondaire"} pendingLabel="Qualification en cours…">
              {f.traitement === "Traité" ? "Relancer la qualification IA" : "Lancer la qualification IA"}
            </SubmitButton>
          </form>
          {!ia && <p className="muted">Webhook n8n non configuré dans l’application.</p>}
        </aside>
      </div>
    </section>
  );
}
