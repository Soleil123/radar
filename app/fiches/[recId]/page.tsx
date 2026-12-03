import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFiche, listFiches } from "@/lib/airtable";
import { peutVoir, requireUser } from "@/lib/auth";
import { DOMAINES, STATUTS } from "@/lib/types";
import { qualificationConfiguree } from "@/lib/n8n";
import { modifierFicheAction, qualifierAction } from "@/app/actions";
import { RisqueBadge, StatutBadge } from "@/components/badges";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { Sections } from "@/components/sections";
import { Avancement } from "@/components/avancement";

export const maxDuration = 60;
export const metadata: Metadata = { title: "Fiche" };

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
  const u = await requireUser();
  const f = await getFiche(recId);
  if (!f || !peutVoir(u, f)) notFound();

  let lienDoublon: { recId: string; label: string } | null = null;
  if (f.doublonDe) {
    const ref = f.doublonDe.split(/[\s,;]+/)[0];
    const cible = (await listFiches()).find((x) => x.id === ref || x.recId === ref);
    // un porteur ne voit le lien que s'il a accès à la fiche cible ; sinon seulement son ID
    if (cible) lienDoublon = { recId: peutVoir(u, cible) ? cible.recId : "", label: `${cible.id} · ${cible.titre}` };
  }
  const ia = qualificationConfiguree();
  const editable = u.admin || f.statut === "Idée";
  const proprietaire = f.porteurId === u.id;

  return (
    <>
      <p><Link href={u.admin && !proprietaire ? "/backlog" : "/"}>← {u.admin && !proprietaire ? "Backlog" : "Mon tableau de bord"}</Link></p>
      <p className="eyebrow">Fiche {f.id || "sans ID"} · {f.domaine}</p>
      <h1>{f.titre}</h1>
      <div className="actions">
        <StatutBadge statut={f.statut} />
        <RisqueBadge risque={f.risque} />
        <span className={`badge ${f.traitement === "Traité" ? "ready" : "neutral"}`}>{f.traitement || "À traiter"}</span>
      </div>
      <Flash {...sp} />
      <Avancement fiche={f} />
      {u.admin && f.porteurEmail && <p className="muted">Porteur : <a href={`mailto:${f.porteurEmail}`}>{f.porteurEmail}</a></p>}

      <div className="fiche">
        <div>
          <section aria-labelledby="t-resume">
            <h2 id="t-resume">Résumé</h2>
            <dl>
              <dt>Description</dt><dd>{f.description}</dd>
              {f.objectif && (<><dt>Objectif</dt><dd>{f.objectif}</dd></>)}
              {f.donnees && (<><dt>Données concernées</dt><dd>{f.donnees}</dd></>)}
              {f.beneficiaires && (<><dt>Bénéficiaires</dt><dd>{f.beneficiaires}</dd></>)}
            </dl>
          </section>

          <section aria-labelledby="t-prd">
            <h2 id="t-prd">PRD</h2>
            {f.prd ? <Sections texte={f.prd} /> : <p className="muted">Pas de PRD : fiche déposée par formulaire ou importée.</p>}
          </section>

          <section aria-labelledby="t-valeur">
            <h2 id="t-valeur">Mesure de la valeur</h2>
            {f.mesureValeur ? <Sections texte={f.mesureValeur} /> : <p className="muted">Pas d’indicateurs de valeur renseignés.</p>}
          </section>

          {editable && (
            <details>
              <summary>Modifier la fiche</summary>
              <form action={modifierFicheAction} className="formulaire" style={{ marginTop: "1rem" }}>
                <input type="hidden" name="recId" value={f.recId} />
                <label htmlFor="m-titre">Titre (obligatoire)</label>
                <input id="m-titre" name="titre" defaultValue={f.titre} required minLength={3} maxLength={200} />
                <label htmlFor="m-desc">Description (obligatoire)</label>
                <textarea id="m-desc" name="description" defaultValue={f.description} required minLength={10} maxLength={5000} />
                <label htmlFor="m-dom">Domaine</label>
                <select id="m-dom" name="domaine" defaultValue={f.domaine}>
                  {DOMAINES.map((d) => <option key={d}>{d}</option>)}
                  {!(DOMAINES as readonly string[]).includes(f.domaine) && <option>{f.domaine}</option>}
                </select>
                {u.admin && (
                  <>
                    <label htmlFor="m-statut">Statut</label>
                    <select id="m-statut" name="statut" defaultValue={f.statut}>
                      {STATUTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </>
                )}
                <div className="actions"><SubmitButton>Enregistrer</SubmitButton></div>
              </form>
            </details>
          )}
        </div>

        <aside className="panneau" aria-labelledby="t-qualif">
          <h2 id="t-qualif" className="eyebrow">Qualification</h2>
          <h3>Pré-classement IA Act</h3>
          <p><RisqueBadge risque={f.risque} /></p>
          <p className="pre">{f.justification || <span className="muted">Pas encore de justification.</span>}</p>
          <p className="muted">Classement indicatif, à valider par la conformité. Il n’a pas valeur d’avis juridique.</p>

          <h3>Doublon probable</h3>
          {f.doublonDe ? (
            <p>
              {lienDoublon?.recId ? <Link href={`/fiches/${lienDoublon.recId}`}>{lienDoublon.label}</Link> : lienDoublon?.label || f.doublonDe}
              {f.score != null && <span className="muted"> · similarité {f.score.toFixed(2)}</span>}
            </p>
          ) : (
            <p className="muted">{f.traitement === "Traité" ? "Aucun cas proche au-dessus du seuil." : "Pas encore vérifié."}</p>
          )}

          <form action={qualifierAction}>
            <input type="hidden" name="recId" value={f.recId} />
            <SubmitButton className={ia ? "" : "secondaire"} pendingLabel="Qualification en cours…">
              {f.traitement === "Traité" ? "Relancer la qualification" : "Lancer la qualification"}
            </SubmitButton>
          </form>
          {!ia && <p className="muted">Workflow n8n pas encore branché.</p>}
        </aside>
      </div>
    </>
  );
}
