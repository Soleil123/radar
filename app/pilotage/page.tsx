import Link from "next/link";
import type { Metadata } from "next";
import { listFiches } from "@/lib/airtable";
import { requireAdmin } from "@/lib/auth";
import { STATUTS, niveauRisque, type Fiche, type NiveauRisque } from "@/lib/types";
import { RisqueBadge, StatutBadge, DoublonBadge } from "@/components/badges";

export const metadata: Metadata = { title: "Pilotage" };

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

const NIVEAUX: { n: NiveauRisque; label: string; cls: string }[] = [
  { n: "inacceptable", label: "Inacceptable à instruire", cls: "r-stop" },
  { n: "haut", label: "Haut risque à instruire", cls: "r-haut" },
  { n: "limite", label: "Limité (transparence)", cls: "r-limite" },
  { n: "minimal", label: "Minimal", cls: "r-minimal" },
  { n: "inconnu", label: "À qualifier", cls: "r-inconnu" },
];

const STATUT_CLS: Record<string, string> = { "Idée": "s-idee", "En cours": "s-cours", "Livré": "s-livre", "Rejeté": "s-rejet" };

function Barre({ valeur, max, cls }: { valeur: number; max: number; cls?: string }) {
  return (
    <span className="jauge" aria-hidden="true">
      <span className={cls} style={{ width: `${max ? Math.max(2, (valeur / max) * 100) : 0}%` }} />
    </span>
  );
}

function moisCourts(fiches: Fiche[], nb = 6) {
  const maintenant = new Date();
  const mois = Array.from({ length: nb }, (_, i) => {
    const d = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() - (nb - 1 - i), 1));
    return {
      cle: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" }),
      n: 0,
    };
  });
  for (const f of fiches) {
    const m = mois.find((x) => x.cle === (f.creeLe || "").slice(0, 7));
    if (m) m.n++;
  }
  return mois;
}

export default async function Pilotage() {
  await requireAdmin();
  const fiches = await listFiches();
  const total = fiches.length;

  const qualifiees = fiches.filter((f) => f.traitement === "Traité");
  const aQualifier = fiches.filter((f) => f.traitement !== "Traité");
  const parRisque = NIVEAUX.map((r) => ({ ...r, nb: fiches.filter((f) => niveauRisque(f.risque) === r.n).length }));
  const sensibles = fiches.filter((f) => ["haut", "inacceptable"].includes(niveauRisque(f.risque)));
  const doublons = fiches.filter((f) => f.doublonDe);
  const avecPrd = fiches.filter((f) => f.prd);
  const parStatut = STATUTS.map((s) => ({ s, nb: fiches.filter((f) => f.statut === s).length }));
  const maxStatut = Math.max(1, ...parStatut.map((x) => x.nb));

  const domaines = [...new Set(fiches.map((f) => f.domaine || "Non renseigné"))]
    .map((d) => {
      const fd = fiches.filter((f) => (f.domaine || "Non renseigné") === d);
      return {
        d,
        nb: fd.length,
        sensibles: fd.filter((f) => ["haut", "inacceptable"].includes(niveauRisque(f.risque))).length,
        doublons: fd.filter((f) => f.doublonDe).length,
        avances: fd.filter((f) => f.statut === "En cours" || f.statut === "Livré").length,
      };
    })
    .sort((a, b) => b.nb - a.nb);
  const maxDomaine = Math.max(1, ...domaines.map((x) => x.nb));

  const mois = moisCourts(fiches);
  const maxMois = Math.max(1, ...mois.map((m) => m.n));
  const depots30 = fiches.filter((f) => f.creeLe && Date.now() - Date.parse(f.creeLe) < 30 * 864e5).length;

  // À arbitrer : sensibles encore au statut Idée, doublons non tranchés, fiches non qualifiées.
  const arbitrer = [
    ...sensibles.filter((f) => f.statut === "Idée").map((f) => ({ f, motif: "Risque élevé à instruire avec la conformité" })),
    ...doublons.filter((f) => f.statut === "Idée" && !sensibles.includes(f)).map((f) => ({ f, motif: `Doublon probable de ${f.doublonDe} : fusionner ou rejeter` })),
    ...aQualifier.filter((f) => !sensibles.includes(f) && !f.doublonDe).map((f) => ({ f, motif: "Qualification n8n non faite" })),
  ].slice(0, 12);

  return (
    <>
      <section className="first" aria-labelledby="titre-pilotage">
        <p className="eyebrow">Pilote du portefeuille</p>
        <h1 id="titre-pilotage">Tableau de pilotage</h1>
        <p className="lead">
          Vue d’ensemble du portefeuille de cas d’usage IA : avancement, risques AI Act pressentis, doublons et
          qualité des dépôts. Données fictives, calculées à l’ouverture de la page depuis le backlog Airtable.
        </p>

        <ul className="tuiles">
          <li className="tuile">
            <span className="eyebrow">Backlog</span>
            <strong>{total}</strong>
            <span>fiches, dont {depots30} déposées sur 30 jours</span>
          </li>
          <li className="tuile">
            <span className="eyebrow">Qualifiées</span>
            <strong>{pct(qualifiees.length, total)} %</strong>
            <span>{qualifiees.length} sur {total} passées par n8n (doublons, AI Act)</span>
          </li>
          <li className={`tuile ${sensibles.length ? "alerte" : ""}`}>
            <span className="eyebrow">Risque élevé</span>
            <strong>{sensibles.length}</strong>
            <span>haut risque ou inacceptable à instruire</span>
          </li>
          <li className="tuile">
            <span className="eyebrow">Doublons probables</span>
            <strong>{doublons.length}</strong>
            <span>{pct(doublons.length, total)} % du backlog</span>
          </li>
          <li className="tuile">
            <span className="eyebrow">Dépôts avec PRD</span>
            <strong>{pct(avecPrd.length, total)} %</strong>
            <span>{avecPrd.length} fiches rédigées avec l’assistant</span>
          </li>
          <li className="tuile">
            <span className="eyebrow">Livrées</span>
            <strong>{parStatut.find((x) => x.s === "Livré")?.nb ?? 0}</strong>
            <span>{parStatut.find((x) => x.s === "En cours")?.nb ?? 0} en cours</span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="titre-avancement">
        <div className="grille-2">
          <div>
            <h2 id="titre-avancement">Avancement</h2>
            <table className="graph">
              <caption className="sr-only">Nombre de fiches par statut</caption>
              <thead><tr><th scope="col">Statut</th><th scope="col">Fiches</th><th scope="col"><span className="sr-only">Part</span></th></tr></thead>
              <tbody>
                {parStatut.map((x) => (
                  <tr key={x.s}>
                    <th scope="row"><StatutBadge statut={x.s} /></th>
                    <td className="nombre">{x.nb} <span className="muted">({pct(x.nb, total)} %)</span></td>
                    <td className="cellule-jauge"><Barre valeur={x.nb} max={maxStatut} cls={STATUT_CLS[x.s]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h2 id="titre-risque">Risque AI Act pressenti</h2>
            <div className="empile" role="img" aria-label={parRisque.filter((r) => r.nb).map((r) => `${r.label} : ${r.nb}`).join(", ")}>
              {parRisque.filter((r) => r.nb).map((r) => (
                <span key={r.n} className={r.cls} style={{ flexGrow: r.nb }} title={`${r.label} : ${r.nb}`} />
              ))}
            </div>
            <table className="graph">
              <caption className="sr-only">Nombre de fiches par niveau de risque AI Act pressenti</caption>
              <thead><tr><th scope="col">Niveau (indicatif)</th><th scope="col">Fiches</th></tr></thead>
              <tbody>
                {parRisque.map((r) => (
                  <tr key={r.n}>
                    <th scope="row"><span className={`pastille ${r.cls}`} aria-hidden="true" />{r.label}</th>
                    <td className="nombre">{r.nb} <span className="muted">({pct(r.nb, total)} %)</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">Pré-classement indicatif proposé par l’IA, à valider par la conformité.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="titre-domaines">
        <h2 id="titre-domaines">Par domaine</h2>
        <div className="table-scroll">
          <table className="graph">
            <caption className="sr-only">Fiches par domaine, avec risques élevés, doublons et fiches avancées</caption>
            <thead>
              <tr>
                <th scope="col">Domaine</th><th scope="col">Fiches</th><th scope="col"><span className="sr-only">Volume</span></th>
                <th scope="col">Risque élevé</th><th scope="col">Doublons</th><th scope="col">En cours ou livrées</th>
              </tr>
            </thead>
            <tbody>
              {domaines.map((x) => (
                <tr key={x.d}>
                  <th scope="row">{x.d}</th>
                  <td className="nombre">{x.nb}</td>
                  <td className="cellule-jauge"><Barre valeur={x.nb} max={maxDomaine} /></td>
                  <td className="nombre">{x.sensibles ? <strong className="texte-alerte">{x.sensibles}</strong> : 0}</td>
                  <td className="nombre">{x.doublons}</td>
                  <td className="nombre">{x.avances}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="titre-depots">
        <h2 id="titre-depots">Dépôts sur 6 mois</h2>
        <ol className="histo" aria-label="Nombre de fiches déposées par mois">
          {mois.map((m) => (
            <li key={m.cle}>
              <span className="histo-val">{m.n}</span>
              <span className="histo-barre" style={{ height: `${(m.n / maxMois) * 100}%` }} aria-hidden="true" />
              <span className="histo-mois">{m.label}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="titre-arbitrer">
        <h2 id="titre-arbitrer">À arbitrer en priorité</h2>
        {arbitrer.length === 0 ? (
          <p>Rien à arbitrer : toutes les fiches sont qualifiées et sans alerte.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead><tr><th scope="col">Fiche</th><th scope="col">Motif</th><th scope="col">Statut</th><th scope="col">IA Act</th></tr></thead>
              <tbody>
                {arbitrer.map(({ f, motif }) => (
                  <tr key={f.recId}>
                    <th scope="row"><Link href={`/fiches/${f.recId}`}>{f.id || "Nouvelle"} · {f.titre}</Link> <DoublonBadge doublonDe={f.doublonDe} /></th>
                    <td>{motif}</td>
                    <td><StatutBadge statut={f.statut} /></td>
                    <td><RisqueBadge risque={f.risque} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p><Link href="/backlog">Ouvrir le backlog complet</Link> · <Link href="/kanban">Changer les statuts dans le Kanban</Link></p>
      </section>
    </>
  );
}
