"use client";

import { useEffect, useRef } from "react";

/**
 * Message de retour piloté par ?ok=, ?warn= ou ?error= dans l'URL.
 * Il reçoit le focus à l'affichage pour être lu par les lecteurs d'écran (RGAA 7.5).
 */
export function Flash({ ok, warn, error }: { ok?: string; warn?: string; error?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const texte = error || warn || ok;
  useEffect(() => {
    if (texte) ref.current?.focus();
  }, [texte]);
  if (!texte) return null;
  const cls = error ? "note erreur" : warn ? "note alerte" : "note";
  const prefixe = error ? "Erreur : " : warn ? "Attention : " : "Confirmation : ";
  return (
    <p ref={ref} tabIndex={-1} className={cls} role={error ? "alert" : "status"}>
      <span className="sr-only">{prefixe}</span>
      {texte}
    </p>
  );
}
export type FlashParams = Promise<{ ok?: string; warn?: string; error?: string }>;
