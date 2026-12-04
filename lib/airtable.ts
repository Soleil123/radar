import "server-only";
import type { Fiche } from "./types";
export * from "./types";

/**
 * Accès serveur à la table Airtable `Backlog` (source de vérité des fiches).
 * Le jeton Airtable reste dans les variables d'environnement du serveur :
 * il n'est jamais envoyé au navigateur.
 */

const API = "https://api.airtable.com/v0";

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}
const base = () => env("AIRTABLE_BASE_ID");
const table = () => encodeURIComponent(process.env.AIRTABLE_BACKLOG_TABLE || "Backlog");

const REC = /^rec[A-Za-z0-9]{14}$/;
export function assertRecId(id: string) {
  if (!REC.test(id)) throw new Error("Identifiant de fiche invalide");
}

type Rec = { id: string; createdTime: string; fields: Record<string, unknown> };

async function airtable(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}/${base()}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env("AIRTABLE_TOKEN")}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Airtable ${res.status} : ${body.slice(0, 300)}`);
  }
  return res.json();
}

const s = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

function toFiche(r: Rec): Fiche {
  const f = r.fields;
  const score = f["score_similarite"];
  return {
    recId: r.id,
    id: s(f["id"]),
    titre: s(f["titre"]).trim(),
    description: s(f["description"]),
    domaine: s(f["domaine"]),
    statut: s(f["statut"]) || "Idée",
    risque: s(f["risque_ia_act_pressenti"]),
    justification: s(f["justification_ia_act"]),
    doublonDe: s(f["doublon_de"]).trim(),
    objectif: s(f["objectif"]),
    donnees: s(f["donnees_concernees"]),
    beneficiaires: s(f["beneficiaires"]),
    score: typeof score === "number" ? score : null,
    traitement: s(f["traitement"]),
    creeLe: r.createdTime,
    porteurId: s(f["porteur_id"]),
    porteurEmail: s(f["porteur_email"]),
    prd: s(f["prd"]),
    mesureValeur: s(f["mesure_valeur"]),
    northStar: s(f["north_star"]),
  };
}

const UUID = /^[0-9a-f-]{36}$/i;

/** Fiches d'un porteur (filtre côté Airtable sur son identifiant Supabase). */
export async function listFichesPorteur(userId: string): Promise<Fiche[]> {
  if (!UUID.test(userId)) throw new Error("Identifiant utilisateur invalide");
  return listFiches(`{porteur_id}='${userId}'`);
}

export async function listFiches(formule?: string): Promise<Fiche[]> {
  const out: Rec[] = [];
  let offset: string | undefined;
  do {
    const p = new URLSearchParams({ pageSize: "100" });
    if (formule) p.set("filterByFormula", formule);
    if (offset) p.set("offset", offset);
    const data = await airtable(`${table()}?${p}`);
    out.push(...data.records);
    offset = data.offset;
  } while (offset);
  return out.map(toFiche).sort((a, b) => numId(a.id) - numId(b.id) || a.creeLe.localeCompare(b.creeLe));
}

function numId(id: string) {
  const m = /^CU-(\d+)$/i.exec(id);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}

export async function getFiche(recId: string): Promise<Fiche | null> {
  assertRecId(recId);
  try {
    return toFiche(await airtable(`${table()}/${recId}`));
  } catch {
    return null;
  }
}

/** Prochain ID métier libre, au format CU-031. */
export async function prochainId(existantes?: Fiche[]) {
  const fiches = existantes ?? (await listFiches());
  const max = fiches.reduce((m, f) => {
    const n = numId(f.id);
    return n !== Number.MAX_SAFE_INTEGER && n > m ? n : m;
  }, 0);
  return `CU-${String(max + 1).padStart(3, "0")}`;
}

export type NouvelleFiche = {
  titre: string;
  description: string;
  domaine: string;
  objectif?: string;
  donnees_concernees?: string;
  beneficiaires?: string;
  prd?: string;
  mesure_valeur?: string;
  north_star?: string;
  porteur_id?: string;
  porteur_email?: string;
};

export async function creerFiche(input: NouvelleFiche): Promise<Fiche> {
  const id = await prochainId();
  const rec = await airtable(table(), {
    method: "POST",
    body: JSON.stringify({
      typecast: true,
      fields: {
        id,
        titre: input.titre,
        description: input.description,
        domaine: input.domaine,
        objectif: input.objectif || undefined,
        donnees_concernees: input.donnees_concernees || undefined,
        beneficiaires: input.beneficiaires || undefined,
        prd: input.prd || undefined,
        mesure_valeur: input.mesure_valeur || undefined,
        north_star: input.north_star || undefined,
        porteur_id: input.porteur_id || undefined,
        porteur_email: input.porteur_email || undefined,
        statut: "Idée",
        traitement: "À traiter",
      },
    }),
  });
  return toFiche(rec);
}

export async function modifierFiche(
  recId: string,
  champs: Partial<{ titre: string; description: string; domaine: string; statut: string }>,
) {
  assertRecId(recId);
  const fields: Record<string, unknown> = {};
  if (champs.titre !== undefined) fields["titre"] = champs.titre;
  if (champs.description !== undefined) fields["description"] = champs.description;
  if (champs.domaine !== undefined) fields["domaine"] = champs.domaine;
  if (champs.statut !== undefined) fields["statut"] = champs.statut;
  // typecast : crée au besoin les options « Livré » / « Rejeté » du champ statut
  await airtable(`${table()}/${recId}`, {
    method: "PATCH",
    body: JSON.stringify({ typecast: true, fields }),
  });
}

/** Mise à jour groupée (lots de 10, limite Airtable) : statut et/ou traitement. */
export async function modifierFiches(
  recIds: string[],
  champs: Partial<{ statut: string; traitement: string }>,
) {
  recIds.forEach(assertRecId);
  const fields: Record<string, unknown> = {};
  if (champs.statut !== undefined) fields["statut"] = champs.statut;
  if (champs.traitement !== undefined) fields["traitement"] = champs.traitement;
  for (let i = 0; i < recIds.length; i += 10) {
    await airtable(table(), {
      method: "PATCH",
      body: JSON.stringify({ typecast: true, records: recIds.slice(i, i + 10).map((id) => ({ id, fields })) }),
    });
  }
}

export type LigneImport = {
  id?: string;
  titre: string;
  description: string;
  domaine: string;
  statut: string;
  risque_ia_act_pressenti?: string;
  doublon_de?: string;
};

/** Crée les fiches par lots de 10 (limite Airtable). */
export async function importerFiches(lignes: LigneImport[]) {
  let crees = 0;
  for (let i = 0; i < lignes.length; i += 10) {
    const lot = lignes.slice(i, i + 10);
    const data = await airtable(table(), {
      method: "POST",
      body: JSON.stringify({
        typecast: true,
        records: lot.map((l) => ({
          fields: {
            id: l.id,
            titre: l.titre,
            description: l.description,
            domaine: l.domaine,
            statut: l.statut,
            risque_ia_act_pressenti: l.risque_ia_act_pressenti || undefined,
            doublon_de: l.doublon_de || undefined,
            traitement: "À traiter",
          },
        })),
      }),
    });
    crees += data.records.length;
  }
  return crees;
}

/**
 * Droit à l'effacement : retire l'identité du porteur de ses fiches (elles restent
 * dans le portefeuille, anonymes) ou supprime celles encore au statut « Idée ».
 */
export async function effacerPorteur(userId: string, supprimerIdees: boolean) {
  const fiches = await listFichesPorteur(userId);
  const aSupprimer = supprimerIdees ? fiches.filter((f) => f.statut === "Idée") : [];
  const aAnonymiser = fiches.filter((f) => !aSupprimer.includes(f));
  for (let i = 0; i < aSupprimer.length; i += 10) {
    const qs = aSupprimer.slice(i, i + 10).map((f) => `records[]=${f.recId}`).join("&");
    await airtable(`${table()}?${qs}`, { method: "DELETE" });
  }
  for (let i = 0; i < aAnonymiser.length; i += 10) {
    await airtable(table(), {
      method: "PATCH",
      body: JSON.stringify({
        records: aAnonymiser.slice(i, i + 10).map((f) => ({
          id: f.recId,
          fields: { porteur_id: null, porteur_email: null },
        })),
      }),
    });
  }
  return { supprimees: aSupprimer.length, anonymisees: aAnonymiser.length };
}
