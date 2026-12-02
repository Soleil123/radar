"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { chatAction, creerDepuisChatAction } from "@/app/actions";
import type { FicheProposee, MessageChat } from "@/lib/assistant";

const ACCUEIL =
  "Bonjour ! Je vais vous aider à décrire votre idée de cas d’usage IA en quelques questions. " +
  "Pour commencer : quel problème ou quel irritant rencontrez-vous aujourd’hui dans votre activité ? " +
  "(Utilisez uniquement des exemples fictifs, sans données réelles.)";

const CHAMPS: { cle: keyof FicheProposee; label: string }[] = [
  { cle: "titre", label: "Titre" },
  { cle: "domaine", label: "Domaine" },
  { cle: "description", label: "Description" },
  { cle: "objectif", label: "Objectif" },
  { cle: "donnees_concernees", label: "Données concernées" },
  { cle: "beneficiaires", label: "Bénéficiaires" },
  { cle: "gain_attendu", label: "Gain attendu" },
];

export function AssistantChat({ limite }: { limite: number }) {
  const router = useRouter();
  const [messages, setMessages] = useState<MessageChat[]>([{ role: "assistant", content: ACCUEIL }]);
  const [saisie, setSaisie] = useState("");
  const [fiche, setFiche] = useState<FicheProposee | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, start] = useTransition();
  const [creation, startCreation] = useTransition();
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, fiche, enCours]);

  const nbPorteur = messages.filter((m) => m.role === "user").length;

  function envoyer(e?: React.FormEvent) {
    e?.preventDefault();
    const texte = saisie.trim();
    if (!texte || enCours) return;
    setErreur(null);
    const suite: MessageChat[] = [...messages, { role: "user", content: texte }];
    setMessages(suite);
    setSaisie("");
    start(async () => {
      // le message d'accueil est fixe côté navigateur : on l'envoie aussi pour le contexte
      const r = await chatAction(suite);
      if (!r.ok) {
        setErreur(r.message);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: r.tour.reponse }]);
      setFiche(r.tour.complet ? r.tour.fiche : null);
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
  }

  return (
    <div className="chat">
      <div className="chat-fil" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`bulle ${m.role === "user" ? "porteur" : "assistant"}`}>
            <span className="sr-only">{m.role === "user" ? "Vous :" : "Assistant :"}</span>
            {m.content}
          </div>
        ))}
        {enCours && <div className="bulle assistant attente">L’assistant réfléchit…</div>}

        {fiche && (
          <div className="recap panneau">
            <p className="eyebrow">Récapitulatif à valider</p>
            <dl>
              {CHAMPS.map((c) => (
                <div key={c.cle}>
                  <dt>{c.label}</dt>
                  <dd>{(fiche[c.cle] as string) || "—"}</dd>
                </div>
              ))}
            </dl>
            {fiche.cas_proche && (
              <p className="note alerte">Un cas proche semble déjà exister : <strong>{fiche.cas_proche}</strong>. La qualification vérifiera ce doublon.</p>
            )}
            <div className="actions">
              <button type="button" onClick={creer} disabled={creation}>
                {creation ? "Création et qualification…" : "Créer la fiche"}
              </button>
              <span className="muted">ou écrivez ci-dessous ce qu’il faut corriger.</span>
            </div>
          </div>
        )}
        <div ref={fin} />
      </div>

      {erreur && <p className="note erreur" role="alert">{erreur}</p>}

      <form className="chat-saisie" onSubmit={envoyer}>
        <label className="sr-only" htmlFor="message">Votre réponse</label>
        <textarea
          id="message"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) envoyer(e);
          }}
          maxLength={1500}
          rows={2}
          placeholder={fiche ? "Une correction ? Sinon cliquez sur « Créer la fiche »." : "Votre réponse… (Entrée pour envoyer)"}
          disabled={enCours || creation || nbPorteur >= limite}
        />
        <div className="actions">
          <button type="submit" disabled={enCours || creation || !saisie.trim() || nbPorteur >= limite}>Envoyer</button>
          <button type="button" className="secondaire" onClick={recommencer} disabled={enCours || creation}>Recommencer</button>
          <span className="muted">{nbPorteur}/{limite} messages</span>
        </div>
      </form>
    </div>
  );
}
