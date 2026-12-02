import "server-only";

/**
 * Déclenche le workflow n8n « Qualification d'une idée » (webhook `radar-softr-idee`),
 * avec le même message que Softr : record_id, titre, description, domaine.
 * n8n structure la fiche, cherche les doublons dans Supabase, propose le
 * pré-classement IA Act, puis met à jour la même ligne Airtable.
 *
 * Optionnel : si N8N_WEBHOOK_URL n'est pas défini, l'application fonctionne sans IA
 * et les fiches restent « À traiter ».
 */
export function qualificationConfiguree() {
  return Boolean(process.env.N8N_WEBHOOK_URL);
}

export type ResultatQualification =
  | { ok: true }
  | { ok: false; raison: "non-configure" | "erreur"; message: string };

export async function qualifier(fiche: {
  recId: string;
  titre: string;
  description: string;
  domaine: string;
}): Promise<ResultatQualification> {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) {
    return {
      ok: false,
      raison: "non-configure",
      message: "La qualification IA n'est pas encore branchée (webhook n8n non configuré).",
    };
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (secret) headers[process.env.N8N_WEBHOOK_HEADER || "X-Radar-Key"] = secret;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        record_id: fiche.recId,
        titre: fiche.titre,
        description: fiche.description,
        domaine: fiche.domaine,
      }),
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const t = await res.text();
      return { ok: false, raison: "erreur", message: `n8n a répondu ${res.status} : ${t.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      raison: "erreur",
      message: e instanceof Error && e.name === "TimeoutError"
        ? "n8n n'a pas répondu dans le délai (55 s)."
        : `Appel n8n impossible : ${e instanceof Error ? e.message : "erreur inconnue"}`,
    };
  }
}
