"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { chatAction, creerDepuisChatAction } from "@/app/actions";
import type { FicheProposee, MessageChat } from "@/lib/assistant";

const ACCUEIL =
  "Bonjour ! Je vais vous aider à déposer votre idée de cas d’usage IA avec son PRD et ses indicateurs de valeur, " +
  "en 6 à 8 questions. Pour commencer : quel problème ou quel irritant rencontrez-vous aujourd’hui, et qu’est-ce que " +
  "cela coûte (temps, qualité, délais) ? Utilisez uniquement des exemples fictifs, sans données réelles.";

/** Met en évidence la mention « (à confirmer) » ajoutée par l’assistant. */
function Texte({ v }: { v?: string }) {
  if (!v) return null;
  const parts = v.split(/(\(à confirmer\))/);
  return (
    <>
      {parts.map((p, i) =>
        p === "(à confirmer)" ? <span key={i} className="a-confirmer">à confirmer</span> : <span key={i}>{p}</span>,
      )}
    </>
  );
}

function Bloc({ titre, v }: { titre: string; v?: string }) {
  if (!v) return null;
  return (
    <div className="bloc">
      <h6>{titre}</h6>
      <p><Texte v={v} /></p>
    </div>
  );
}

function Puces({ titre, items }: { titre: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="bloc">
      <h6>{titre}</h6>
      <ul>{items.map((r, i) => <li key={i}><Texte v={r} /></li>)}</ul>
    </div>
  );
}

export function Recap({ f }: { f: FicheProposee }) {
  const p = f.prd;
  const v = f.valeur;
  return (
    <div className="recap-corps">
      <div className="recap-entete">
        <span className="badge domaine">{f.domaine}</span>
        <h3>{f.titre}</h3>
        <p><Texte v={f.description} /></p>
      </div>

      <h4>PRD</h4>
      <div className="recap-groupes">
        <section className="groupe" aria-label="Le problème">
          <h5 className="groupe-titre">Le problème</h5>
          <Bloc titre="Problème" v={p.probleme} />
          <Bloc titre="Utilisateurs et contexte" v={p.utilisateurs_contexte} />
          <Bloc titre="Comment on fait aujourd’hui" v={p.contournement_actuel} />
          <Bloc titre="Pourquoi maintenant" v={p.pourquoi_maintenant} />
        </section>
        <section className="groupe" aria-label="La solution">
          <h5 className="groupe-titre">La solution</h5>
          <Bloc titre="Hypothèse de valeur" v={p.hypothese_valeur} />
          <Bloc titre="Rôle de l’IA" v={p.role_ia} />
          <Bloc titre="Pourquoi l’IA est indispensable" v={p.role_strategique} />
          <Bloc titre="Parcours cible" v={p.parcours_cible} />
        </section>
        <section className="groupe" aria-label="Le cadre">
          <h5 className="groupe-titre">Le cadre</h5>
          <Bloc titre="Contraintes" v={p.contraintes} />
          <Puces titre="Risques" items={p.risques} />
          <Puces titre="Hors périmètre" items={p.hors_perimetre} />
        </section>
      </div>

      <h4>Mesure de la valeur</h4>
      {v.north_star && (
        <p className="north-star"><span>North Star</span><Texte v={v.north_star} /></p>
      )}
      {v.kpi_produit?.length > 0 && (
        <div className="table-scroll">
          <table className="kpi">
            <caption>Indicateurs produit</caption>
            <thead><tr><th scope="col">Indicateur</th><th scope="col">Ce qu’il mesure</th><th scope="col">Comment</th><th scope="col">Aujourd’hui</th><th scope="col">Cible</th></tr></thead>
            <tbody>
              {v.kpi_produit.map((k, i) => (
                <tr key={i}>
                  <th scope="row">{k.nom}</th>
                  <td><Texte v={k.mesure} /></td>
                  <td><Texte v={k.methode} /></td>
                  <td><Texte v={k.valeur_actuelle || "inconnu"} /></td>
                  <td className="cible"><Texte v={k.cible} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {v.kpi_ia?.length > 0 && (
        <div className="table-scroll">
          <table className="kpi">
            <caption>Indicateurs de l’IA</caption>
            <thead><tr><th scope="col">Indicateur</th><th scope="col">Cible</th><th scope="col">Source</th></tr></thead>
            <tbody>
              {v.kpi_ia.map((k, i) => (
                <tr key={i}>
                  <th scope="row">{k.nom}</th>
                  <td className="cible"><Texte v={k.cible} /></td>
                  <td><Texte v={k.source} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="recap-groupes deux">
        <Bloc titre="Garde-fou" v={v.garde_fou} />
        <Bloc titre="Gain estimé" v={v.gain_estime} />
      </div>
    </div>
  );
}

export function AssistantChat({ limite }: { limite: number }) {
  const router = useRouter();
  const [messages, setMessages] = useState<MessageChat[]>([{ role: "assistant", content: ACCUEIL }]);
  const [saisie, setSaisie] = useState("");
  const [fiche, setFiche] = useState<FicheProposee | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, start] = useTransition();
  const [creation, startCreation] = useTransition();
  const fin = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fin.current?.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "nearest" });
  }, [messages, fiche, enCours]);

  const nbPorteur = messages.filter((m) => m.role === "user").length;
  const bloque = enCours || creation || nbPorteur >= limite;

  function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    const texte = saisie.trim();
    if (!texte || bloque) return;
    setErreur(null);
    const suite: MessageChat[] = [...messages, { role: "user", content: texte }];
    setMessages(suite);
    setSaisie("");
    start(async () => {
      const r = await chatAction(suite, fiche);
      if (!r.ok) {
        setErreur(r.message);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: r.tour.reponse }]);
      setFiche(r.tour.complet ? r.tour.fiche : null);
      zone.current?.focus();
    });
  }

  function rediger() {
    if (enCours || creation) return;
    setErreur(null);
    start(async () => {
      const r = await chatAction(messages, fiche, true);
      if (!r.ok) {
        setErreur(r.message);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: r.tour.reponse }]);
      setFiche(r.tour.complet ? r.tour.fiche : null);
      if (!r.tour.complet) setErreur("La fiche n’a pas pu être rédigée : réessayez ou précisez votre idée.");
    });
  }

  function creer() {
    if (!fiche) return;
    setErreur(null);
    startCreation(async () => {
      const r = await creerDepuisChatAction(fiche);
      if (!r.ok) {
        setErreur(r.message);
        return;
      }
      router.push(r.url);
    });
  }

  function recommencer() {
    setMessages([{ role: "assistant", content: ACCUEIL }]);
    setFiche(null);
    setErreur(null);
    setSaisie("");
    zone.current?.focus();
  }

  return (
    <div className="chat">
      <div className="chat-fil" role="log" aria-live="polite" aria-label="Conversation avec l’assistant" tabIndex={0}>
        {messages.map((m, i) => (
          <div key={i} className={`bulle ${m.role === "user" ? "porteur" : "assistant"}`}>
            <span className="sr-only">{m.role === "user" ? "Vous : " : "Assistant : "}</span>
            {m.content}
          </div>
        ))}
        {enCours && <div className="bulle assistant attente" role="status">L’assistant rédige sa réponse…</div>}
        <div ref={fin} />
      </div>

      {fiche && (
        <section className="recap panneau" aria-labelledby="titre-recap">
          <h2 id="titre-recap" className="eyebrow">Votre fiche à valider</h2>
          <p className="muted">Les valeurs marquées <span className="a-confirmer">à confirmer</span> ont été estimées par l’assistant : corrigez-les si besoin en écrivant ci-dessous.</p>
          <Recap f={fiche} />
          {fiche.cas_proche && (
            <p className="note alerte">Un cas proche semble déjà exister : <strong>{fiche.cas_proche}</strong>. La qualification vérifiera ce doublon.</p>
          )}
          <div className="actions">
            <button type="button" onClick={creer} disabled={creation}>
              {creation ? "Dépôt en cours…" : "Créer la fiche"}
            </button>
            <span className="muted">ou écrivez ci-dessous ce qu’il faut corriger.</span>
          </div>
        </section>
      )}

      {erreur && <p className="note erreur" role="alert">{erreur}</p>}

      <form className="chat-saisie" onSubmit={envoyer}>
        <label htmlFor="message">Votre réponse</label>
        <p id="aide-message" className="muted">
          Entrée pour envoyer, Maj + Entrée pour aller à la ligne. 1 500 caractères maximum. Aucune donnée réelle.
        </p>
        <textarea
          id="message"
          ref={zone}
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) envoyer(e);
          }}
          maxLength={1500}
          rows={3}
          aria-describedby="aide-message compteur"
          disabled={bloque}
        />
        <div className="actions">
          <button type="submit" disabled={bloque || !saisie.trim()}>Envoyer</button>
          {!fiche && nbPorteur >= 3 && (
            <button type="button" className="secondaire" onClick={rediger} disabled={enCours || creation}>
              Rédiger la fiche maintenant
            </button>
          )}
          <button type="button" className="secondaire" onClick={recommencer} disabled={enCours || creation}>Recommencer</button>
          <span id="compteur" className="muted">{nbPorteur} message(s) sur {limite}</span>
        </div>
      </form>
    </div>
  );
}
