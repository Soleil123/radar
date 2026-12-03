"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { chatAction, creerDepuisChatAction } from "@/app/actions";
import type { FicheProposee, MessageChat } from "@/lib/assistant";

const ACCUEIL =
  "Bonjour ! Je vais vous aider à déposer votre idée de cas d’usage IA avec son PRD et ses indicateurs de valeur, " +
  "en 6 à 8 questions. Pour commencer : quel problème ou quel irritant rencontrez-vous aujourd’hui, et qu’est-ce que " +
  "cela coûte (temps, qualité, délais) ? Utilisez uniquement des exemples fictifs, sans données réelles.";

function Champ({ label, valeur }: { label: string; valeur?: string }) {
  if (!valeur) return null;
  return (
    <>
      <dt>{label}</dt>
      <dd>{valeur}</dd>
    </>
  );
}

function Recap({ f }: { f: FicheProposee }) {
  const p = f.prd;
  const v = f.valeur;
  return (
    <>
      <h3>Fiche</h3>
      <dl>
        <Champ label="Titre" valeur={f.titre} />
        <Champ label="Domaine" valeur={f.domaine} />
        <Champ label="Description" valeur={f.description} />
      </dl>
      <h3>PRD</h3>
      <dl>
        <Champ label="Problème" valeur={p.probleme} />
        <Champ label="Utilisateurs cibles et contexte" valeur={p.utilisateurs_contexte} />
        <Champ label="Contournement actuel" valeur={p.contournement_actuel} />
        <Champ label="Pourquoi maintenant" valeur={p.pourquoi_maintenant} />
        <Champ label="Hypothèse de valeur" valeur={p.hypothese_valeur} />
        <Champ label="Contraintes" valeur={p.contraintes} />
        <Champ label="Rôle de l’IA" valeur={p.role_ia} />
        <Champ label="Rôle stratégique de l’IA" valeur={p.role_strategique} />
        <Champ label="Parcours cible" valeur={p.parcours_cible} />
        {p.risques?.length > 0 && (<><dt>Risques</dt><dd><ul>{p.risques.map((r, i) => <li key={i}>{r}</li>)}</ul></dd></>)}
        {p.hors_perimetre?.length > 0 && (<><dt>Hors périmètre</dt><dd><ul>{p.hors_perimetre.map((r, i) => <li key={i}>{r}</li>)}</ul></dd></>)}
      </dl>
      <h3>Mesure de la valeur</h3>
      <dl>
        <Champ label="North Star" valeur={v.north_star} />
        {v.kpi_produit?.length > 0 && (
          <>
            <dt>KPI produit</dt>
            <dd>
              <ul>
                {v.kpi_produit.map((k, i) => (
                  <li key={i}><strong>{k.nom}</strong> : {k.mesure}. Mesure : {k.methode}. Actuel : {k.valeur_actuelle || "inconnu"}. Cible : {k.cible}.</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {v.kpi_ia?.length > 0 && (
          <>
            <dt>KPI IA</dt>
            <dd>
              <ul>
                {v.kpi_ia.map((k, i) => (
                  <li key={i}><strong>{k.nom}</strong> : cible {k.cible}. Source : {k.source}.</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <Champ label="Garde-fou" valeur={v.garde_fou} />
        <Champ label="Gain estimé" valeur={v.gain_estime} />
      </dl>
    </>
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
      const r = await chatAction(suite);
      if (!r.ok) {
        setErreur(r.message);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: r.tour.reponse }]);
      setFiche(r.tour.complet ? r.tour.fiche : null);
      zone.current?.focus();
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
          <p className="muted">Les valeurs suivies de « (à confirmer) » ont été estimées par l’assistant : corrigez-les si besoin.</p>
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
          <button type="button" className="secondaire" onClick={recommencer} disabled={enCours || creation}>Recommencer</button>
          <span id="compteur" className="muted">{nbPorteur} message(s) sur {limite}</span>
        </div>
      </form>
    </div>
  );
}
