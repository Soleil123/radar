"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { changerStatutAction } from "@/app/actions";
import { STATUTS, type Fiche } from "@/lib/types";
import { RisqueBadge, DoublonBadge } from "./badges";

export function Kanban({ fiches: initiales }: { fiches: Fiche[] }) {
  const [fiches, setFiches] = useState(initiales);
  const [enDeplacement, setEnDeplacement] = useState<string | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "erreur"; texte: string } | null>(null);
  const [, startTransition] = useTransition();

  function deplacer(recId: string, statut: string) {
    const avant = fiches.find((f) => f.recId === recId);
    if (!avant || avant.statut === statut) return;
    // mise à jour immédiate, annulée si Airtable refuse
    setFiches((fs) => fs.map((f) => (f.recId === recId ? { ...f, statut } : f)));
    startTransition(async () => {
      const r = await changerStatutAction(recId, statut);
      if (r.ok) {
        setMessage({ type: "ok", texte: `${avant.id} déplacée vers « ${statut} ».` });
      } else {
        setFiches((fs) => fs.map((f) => (f.recId === recId ? { ...f, statut: avant.statut } : f)));
        setMessage({ type: "erreur", texte: `Déplacement annulé : ${r.message}` });
      }
    });
  }

  return (
    <>
      <p className={message?.type === "erreur" ? "note erreur" : "note"} role="status" hidden={!message}>
        {message?.texte}
      </p>
      <div className="kanban">
        {STATUTS.map((statut) => {
          const cartes = fiches.filter((f) => (STATUTS as readonly string[]).includes(f.statut) ? f.statut === statut : statut === "Idée");
          return (
            <div
              key={statut}
              className={`colonne${survol === statut ? " survol" : ""}`}
              data-statut={statut}
              onDragOver={(e) => { e.preventDefault(); setSurvol(statut); }}
              onDragLeave={() => setSurvol((s) => (s === statut ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setSurvol(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) deplacer(id, statut);
              }}
            >
              <h2 className="titre-colonne"><span>{statut}</span><span className="muted">{cartes.length}<span className="sr-only"> fiche(s)</span></span></h2>
              {cartes.length === 0 && <p className="muted">Aucune fiche.</p>}
              {cartes.map((f) => (
                <div
                  key={f.recId}
                  className={`kcard${enDeplacement === f.recId ? " deplace" : ""}`}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", f.recId); setEnDeplacement(f.recId); }}
                  onDragEnd={() => setEnDeplacement(null)}
                >
                  <span className="kid">{f.id} · {f.domaine}</span>
                  <Link href={`/fiches/${f.recId}`} style={{ color: "inherit", textDecoration: "none" }}>
                    <strong>{f.titre}</strong>
                  </Link>
                  <div className="kmeta">
                    <RisqueBadge risque={f.risque} />
                    <DoublonBadge doublonDe={f.doublonDe} />
                  </div>
                  <select
                    aria-label={`Déplacer ${f.id} vers`}
                    value=""
                    onChange={(e) => e.target.value && deplacer(f.recId, e.target.value)}
                  >
                    <option value="">Déplacer vers…</option>
                    {STATUTS.filter((s) => s !== statut).map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
