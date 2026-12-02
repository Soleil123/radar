/** Bandeau de retour piloté par ?ok=, ?warn= ou ?error= dans l'URL. */
export function Flash({ ok, warn, error }: { ok?: string; warn?: string; error?: string }) {
  if (error) return <p className="note erreur" role="alert">{error}</p>;
  if (warn) return <p className="note alerte" role="status">{warn}</p>;
  if (ok) return <p className="note" role="status">{ok}</p>;
  return null;
}
export type FlashParams = Promise<{ ok?: string; warn?: string; error?: string }>;
