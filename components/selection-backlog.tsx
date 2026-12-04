"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/** Case « tout sélectionner » de l'en-tête du tableau : coche ou décoche les fiches affichées. */
export function ToutSelectionner() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const maj = () => {
      const cases = [...form.querySelectorAll<HTMLInputElement>('input[name="ids"]')];
      const n = cases.filter((c) => c.checked).length;
      if (ref.current) {
        ref.current.checked = n > 0 && n === cases.length;
        ref.current.indeterminate = n > 0 && n < cases.length;
      }
    };
    form.addEventListener("change", maj);
    return () => form.removeEventListener("change", maj);
  }, []);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label="Sélectionner toutes les fiches affichées"
      onChange={(e) => {
        const form = e.currentTarget.form;
        form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((c) => (c.checked = e.currentTarget.checked));
        form?.dispatchEvent(new Event("change", { bubbles: true }));
      }}
    />
  );
}

function Appliquer({ n, actif }: { n: number; actif: boolean }) {
  const { pending } = useFormStatus();
  const off = n === 0 || !actif || pending;
  return (
    <button type="submit" disabled={off} aria-disabled={off}>
      {pending ? "Traitement en cours…" : n ? `Appliquer à ${n} fiche${n > 1 ? "s" : ""}` : "Appliquer"}
    </button>
  );
}

/** Barre d'actions groupées : compte la sélection, choix de l'action, export CSV. */
export function BarreSelection({ statuts }: { statuts: readonly string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const [action, setAction] = useState("");
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const maj = () => setN(form.querySelectorAll('input[name="ids"]:checked').length);
    maj();
    form.addEventListener("change", maj);
    return () => form.removeEventListener("change", maj);
  }, []);

  const exporter = () => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const p = new URLSearchParams();
    form.querySelectorAll<HTMLInputElement>('input[name="ids"]:checked').forEach((c) => p.append("ids", c.value));
    window.location.assign(`/backlog/export?${p.toString()}`);
  };

  return (
    <div ref={ref} className={`barre-selection ${n ? "active" : ""}`} role="group" aria-label="Actions sur la sélection">
      <p aria-live="polite" className="compte">
        {n === 0 ? "Cochez des fiches pour agir sur plusieurs à la fois." : <><strong>{n}</strong> fiche{n > 1 ? "s" : ""} sélectionnée{n > 1 ? "s" : ""}</>}
      </p>
      <label>
        Action
        <select name="action" value={action} onChange={(e) => setAction(e.target.value)} required>
          <option value="">Choisir…</option>
          <optgroup label="Changer le statut">
            {statuts.map((s) => (
              <option key={s} value={`statut:${s}`}>Passer en « {s} »</option>
            ))}
          </optgroup>
          <optgroup label="Qualification IA">
            <option value="qualifier">Relancer la qualification n8n (20 max)</option>
            <option value="a-traiter">Remettre « à traiter »</option>
          </optgroup>
        </select>
      </label>
      <Appliquer n={n} actif={Boolean(action)} />
      <button type="button" className="secondaire" onClick={exporter} disabled={n === 0}>
        Exporter la sélection (CSV)
      </button>
    </div>
  );
}
