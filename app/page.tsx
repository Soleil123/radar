import Link from "next/link";
import { utilisateurCourant } from "@/lib/auth";
import { listFiches, listFichesPorteur } from "@/lib/airtable";
import { niveauRisque } from "@/lib/types";
import { Flash, type FlashParams } from "@/components/flash";
import { Avancement } from "@/components/avancement";
import { RisqueBadge, StatutBadge } from "@/components/badges";

export default async function Accueil({ searchParams }: { searchParams: FlashParams }) {
  const sp = await searchParams;
  const u = await utilisateurCourant();

  if (!u) {
    return (
      <>
        <Flash {...sp} />
        <div className="hero">
          <div>
            <p className="eyebrow">Portefeuille IA · Mutuelle fictive</p>
            <h1>Radar des cas d’usage IA</h1>
            <p className="lead">
              Déposez une idée de cas d’usage IA en discutant avec un assistant : il vous aide à rédiger le PRD et
              les indicateurs de valeur. Vous suivez ensuite son avancement depuis votre tableau de bord.
            </p>
            <div className="links">
              <Link className="button" href="/auth/login">Se connecter</Link>
              <Link href="/auth/sign-up">Créer un compte</Link>
            </div>
          </div>
          <aside className="marker" aria-label="Avertissement">
            <p className="eyebrow">Démonstrateur de formation</p>
            <p className="big">Données fictives uniquement</p>
            <p className="small">
              N’indiquez aucune donnée réelle sur des adhérents ou des salariés. Le pré-classement IA Act est
              indicatif et n’a pas valeur d’avis juridique. <Link href="/confidentialite">Vos données personnelles</Link>.
            </p>
          </aside>
        </div>
      </>
    );
  }

  const mes = await listFichesPorteur(u.id);
  const toutes = u.admin ? await listFiches() : [];
  const qualifiees = mes.filter((f) => f.traitement === "Traité").length;

  return (
    <>
      <section className="first" aria-labelledby="titre-tdb">
        <p className="eyebrow">{u.admin ? "Pilote du portefeuille" : "Porteur d’idée"}</p>
        <div className="actions" style={{ justifyContent: "space-between" }}>
          <h1 id="titre-tdb">Mon tableau de bord</h1>
          <Link className="button" href="/idees/nouvelle">Proposer une idée</Link>
        </div>
        <Flash {...sp} />
        <ul className="cards">
          <li className="card"><span className="eyebrow">Mes idées</span><strong>{mes.length}</strong><span>déposées</span></li>
          <li className="card"><span className="eyebrow">Qualifiées</span><strong>{qualifiees}</strong><span>doublons et IA Act vérifiés</span></li>
          <li className="card"><span className="eyebrow">En cours</span><strong>{mes.filter((f) => f.statut === "En cours").length}</strong><span>prises en charge</span></li>
          <li className="card"><span className="eyebrow">Livrées</span><strong>{mes.filter((f) => f.statut === "Livré").length}</strong><span>en production</span></li>
        </ul>
      </section>

      <section aria-labelledby="titre-mes-idees">
        <h2 id="titre-mes-idees">Mes idées et leur avancement</h2>
        {mes.length === 0 ? (
          <p className="note">
            Vous n’avez encore déposé aucune idée. <Link href="/idees/nouvelle">Proposer ma première idée</Link>.
          </p>
        ) : (
          <ul className="liste-idees">
            {mes.map((f) => (
              <li key={f.recId} className="panneau">
                <div className="actions" style={{ justifyContent: "space-between" }}>
                  <h3>
                    <Link href={`/fiches/${f.recId}`}>
                      {f.id} · {f.titre}
                    </Link>
                  </h3>
                  <div className="actions">
                    <StatutBadge statut={f.statut} />
                    <RisqueBadge risque={f.risque} />
                  </div>
                </div>
                <p className="muted">
                  Déposée le {new Date(f.creeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                  {f.northStar ? ` · North Star : ${f.northStar}` : ""}
                </p>
                <Avancement fiche={f} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {u.admin && (
        <section aria-labelledby="titre-portefeuille">
          <p className="eyebrow">Vue pilote</p>
          <h2 id="titre-portefeuille">Le portefeuille en un coup d’œil</h2>
          <ul className="cards">
            <li><Link className="card" href="/backlog"><span className="eyebrow">Fiches</span><strong>{toutes.length}</strong><span>dans le Backlog</span></Link></li>
            <li><Link className="card" href="/backlog?traitement=À traiter"><span className="eyebrow">À traiter</span><strong>{toutes.filter((f) => f.traitement !== "Traité").length}</strong><span>en attente de qualification</span></Link></li>
            <li><Link className="card" href="/backlog?risque=haut"><span className="eyebrow">Haut risque</span><strong>{toutes.filter((f) => ["haut", "inacceptable"].includes(niveauRisque(f.risque))).length}</strong><span>à instruire avec la conformité</span></Link></li>
            <li><Link className="card" href="/backlog?prd=1"><span className="eyebrow">Avec PRD</span><strong>{toutes.filter((f) => f.prd).length}</strong><span>déposées avec l’assistant</span></Link></li>
          </ul>
          <p><Link className="button" href="/pilotage">Ouvrir le tableau de pilotage</Link></p>
        </section>
      )}
    </>
  );
}
