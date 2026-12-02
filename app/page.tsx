import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listFiches } from "@/lib/airtable";
import { niveauRisque } from "@/lib/types";
import { qualificationConfiguree } from "@/lib/n8n";

export default async function Accueil() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims);

  let stats: null | {
    total: number;
    aTraiter: number;
    qualifiees: number;
    haut: number;
    doublons: number;
    enCours: number;
  } = null;
  let erreur: string | null = null;
  if (connecte) {
    try {
      const fiches = await listFiches();
      stats = {
        total: fiches.length,
        aTraiter: fiches.filter((f) => f.traitement !== "Traité").length,
        qualifiees: fiches.filter((f) => f.traitement === "Traité").length,
        haut: fiches.filter((f) => ["haut", "inacceptable"].includes(niveauRisque(f.risque))).length,
        doublons: fiches.filter((f) => f.doublonDe).length,
        enCours: fiches.filter((f) => f.statut === "En cours").length,
      };
    } catch (e) {
      erreur = e instanceof Error ? e.message : "Backlog indisponible";
    }
  }
  const pct = stats && stats.total ? Math.round((stats.qualifiees / stats.total) * 100) : 0;

  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">Portefeuille IA · Mutuelle fictive</p>
          <h1>Radar des cas d’usage IA</h1>
          <p className="lead">
            Une idée métier devient une fiche Backlog : structurée, comparée aux cas existants pour repérer les
            doublons, et pré-classée au regard de l’IA Act. Le pilote du portefeuille arbitre ensuite.
          </p>
          <div className="links">
            {connecte ? (
              <>
                <Link className="button" href="/idees/nouvelle">Proposer une idée →</Link>
                <Link href="/kanban">Voir le Kanban</Link>
              </>
            ) : (
              <>
                <Link className="button" href="/auth/login">Se connecter</Link>
                <Link href="/auth/sign-up">Créer un compte</Link>
              </>
            )}
          </div>
        </div>
        <aside className="marker">
          <p className="eyebrow">Qualification du portefeuille</p>
          {stats ? (
            <>
              <h2>{stats.qualifiees} / {stats.total} fiches</h2>
              <p className="big">qualifiées par l’IA ({pct} %)</p>
              <progress value={stats.qualifiees} max={Math.max(stats.total, 1)} aria-label="Fiches qualifiées" />
              <p className="small">
                {qualificationConfiguree()
                  ? "Qualification automatique active (webhook n8n)."
                  : "Qualification automatique à brancher : webhook n8n non configuré."}
              </p>
            </>
          ) : (
            <>
              <h2>Données fictives</h2>
              <p className="small">Connectez-vous pour consulter le Backlog. Le pré-classement IA Act est indicatif et n’a pas valeur d’avis juridique.</p>
            </>
          )}
        </aside>
      </div>

      {erreur && <p className="note erreur" role="alert">{erreur}</p>}

      {stats && (
        <section>
          <p className="eyebrow">01 / Tableau de bord</p>
          <h2>Le portefeuille en un coup d’œil</h2>
          <div className="cards">
            <Link className="card" href="/backlog"><span className="eyebrow">Fiches</span><strong>{stats.total}</strong><span>dans le Backlog</span></Link>
            <Link className="card" href="/backlog?traitement=À traiter"><span className="eyebrow">À traiter</span><strong>{stats.aTraiter}</strong><span>en attente de qualification</span></Link>
            <Link className="card" href="/backlog?risque=haut"><span className="eyebrow">Haut risque</span><strong>{stats.haut}</strong><span>à instruire avec la conformité</span></Link>
            <Link className="card" href="/backlog?doublons=1"><span className="eyebrow">Doublons</span><strong>{stats.doublons}</strong><span>doublons probables signalés</span></Link>
          </div>
        </section>
      )}

      <section>
        <p className="eyebrow">{stats ? "02" : "01"} / Fonctionnement</p>
        <h2>Le trajet d’une idée</h2>
        <ol className="flow">
          <li><strong>Assistant</strong><span>Le porteur décrit son idée ; l’assistant affine le besoin et propose une fiche à valider.</span></li>
          <li><strong>Airtable</strong><span>La fiche est créée dans le Backlog (statut Idée, À traiter).</span></li>
          <li><strong>n8n</strong><span>Le webhook reçoit l’ID de la fiche et orchestre la qualification.</span></li>
          <li><strong>OpenAI + Supabase</strong><span>Structuration, recherche des voisins, pré-classement IA Act.</span></li>
          <li><strong>Retour à la fiche</strong><span>La même ligne Airtable est enrichie ; l’index Supabase est mis à jour.</span></li>
        </ol>
      </section>
    </>
  );
}
