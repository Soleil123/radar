"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import {
  assertRecId,
  creerFiche,
  getFiche,
  importerFiches,
  listFiches,
  modifierFiche,
  type LigneImport,
} from "@/lib/airtable";
import { STATUTS, DOMAINES, type Statut } from "@/lib/types";
import { qualifier } from "@/lib/n8n";
import {
  assistantConfigure,
  tourAssistant,
  LIMITE_CARACTERES,
  LIMITE_MESSAGES,
  type FicheProposee,
  type MessageChat,
  type TourAssistant,
} from "@/lib/assistant";

function retour(path: string, kind: "ok" | "error" | "warn", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}
const msg = (e: unknown) => (e instanceof Error ? e.message : "Erreur inconnue");

function valider(titre: string, description: string, domaine: string) {
  if (titre.length < 3) return "Le titre doit faire au moins 3 caractères.";
  if (titre.length > 200) return "Le titre doit faire moins de 200 caractères.";
  if (description.length < 10) return "Décrivez l'idée en quelques phrases (10 caractères minimum).";
  if (description.length > 5000) return "La description est trop longue (5 000 caractères maximum).";
  if (!(DOMAINES as readonly string[]).includes(domaine)) return "Choisissez un domaine dans la liste.";
  return null;
}

/* ---------- Nouvelle idée ---------- */

export async function proposerIdeeAction(fd: FormData) {
  await requireUser();
  const titre = String(fd.get("titre") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const domaine = String(fd.get("domaine") || "").trim();
  const erreur = valider(titre, description, domaine);
  if (erreur) retour("/idees/nouvelle", "error", erreur);

  let recId = "";
  let id = "";
  let echec: string | null = null;
  try {
    const f = await creerFiche({ titre, description, domaine });
    recId = f.recId;
    id = f.id;
  } catch (e) {
    echec = msg(e);
  }
  if (echec) retour("/idees/nouvelle", "error", `Fiche non enregistrée : ${echec}`);

  const q = await qualifier({ recId, titre, description, domaine });
  revalidatePath("/backlog");
  revalidatePath("/kanban");
  if (q.ok) retour(`/fiches/${recId}`, "ok", `Fiche ${id} créée et qualifiée par l'IA.`);
  retour(
    `/fiches/${recId}`,
    "warn",
    `Fiche ${id} créée (statut Idée, À traiter). ${q.message}`,
  );
}

/* ---------- Qualification à la demande ---------- */

export async function qualifierAction(fd: FormData) {
  await requireUser();
  const recId = String(fd.get("recId") || "");
  assertRecId(recId);
  const f = await getFiche(recId);
  if (!f) retour("/backlog", "error", "Fiche introuvable.");
  const q = await qualifier({ recId, titre: f.titre, description: f.description, domaine: f.domaine });
  revalidatePath(`/fiches/${recId}`);
  if (q.ok) retour(`/fiches/${recId}`, "ok", "Qualification IA terminée : fiche enrichie.");
  retour(`/fiches/${recId}`, q.raison === "non-configure" ? "warn" : "error", q.message);
}

/* ---------- Modifier une fiche ---------- */

export async function modifierFicheAction(fd: FormData) {
  await requireUser();
  const recId = String(fd.get("recId") || "");
  assertRecId(recId);
  const path = `/fiches/${recId}`;
  const titre = String(fd.get("titre") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const domaine = String(fd.get("domaine") || "").trim();
  const statut = String(fd.get("statut") || "").trim();
  const erreur = valider(titre, description, domaine);
  if (erreur) retour(path, "error", erreur);
  if (!(STATUTS as readonly string[]).includes(statut)) retour(path, "error", "Statut inconnu.");
  let echec: string | null = null;
  try {
    await modifierFiche(recId, { titre, description, domaine, statut });
  } catch (e) {
    echec = msg(e);
  }
  if (echec) retour(path, "error", `Modification non enregistrée : ${echec}`);
  revalidatePath(path);
  retour(path, "ok", "Fiche mise à jour.");
}

/* ---------- Kanban : déplacer une carte ---------- */

export async function changerStatutAction(recId: string, statut: string) {
  await requireUser();
  assertRecId(recId);
  if (!(STATUTS as readonly string[]).includes(statut)) {
    return { ok: false as const, message: "Statut inconnu." };
  }
  try {
    await modifierFiche(recId, { statut: statut as Statut });
    revalidatePath("/kanban");
    revalidatePath("/backlog");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: msg(e) };
  }
}

/* ---------- Import CSV ---------- */

export type ResultatImport = {
  importees: number;
  ignorees: { ligne: number; message: string }[];
};

const STATUT_ALIAS: Record<string, Statut> = {
  idee: "Idée", "idée": "Idée", "en cours": "En cours", livre: "Livré", "livré": "Livré",
  rejete: "Rejeté", "rejeté": "Rejeté",
};

/**
 * Reçoit les lignes déjà lues dans le navigateur, les revalide sur le serveur et
 * crée les fiches. Les ID métier déjà présents dans Airtable sont ignorés (pas de doublon
 * d'import) ; une ligne sans ID reçoit le prochain CU-xxx libre.
 */
export async function importerAction(lignes: Record<string, string>[]): Promise<ResultatImport> {
  await requireUser();
  if (!Array.isArray(lignes) || lignes.length === 0)
    return { importees: 0, ignorees: [{ ligne: 0, message: "Le fichier ne contient aucune ligne." }] };
  if (lignes.length > 500)
    return { importees: 0, ignorees: [{ ligne: 0, message: "500 lignes maximum par import." }] };

  const existantes = await listFiches();
  const idsPris = new Set(existantes.map((f) => f.id.toUpperCase()).filter(Boolean));
  let prochain = existantes.reduce((m, f) => {
    const n = /^CU-(\d+)$/i.exec(f.id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);

  const valides: LigneImport[] = [];
  const ignorees: ResultatImport["ignorees"] = [];
  lignes.forEach((r, i) => {
    const ligne = i + 2;
    const titre = (r.titre || "").trim();
    const description = (r.description || "").trim();
    const domaine = (r.domaine || "").trim();
    let id = (r.id || "").trim().toUpperCase();
    const statutBrut = (r.statut || "Idée").trim().toLowerCase();
    const statut = STATUT_ALIAS[statutBrut];

    if (!titre) return ignorees.push({ ligne, message: "titre manquant" });
    if (!description) return ignorees.push({ ligne, message: "description manquante" });
    if (!domaine) return ignorees.push({ ligne, message: "domaine manquant" });
    if (!statut) return ignorees.push({ ligne, message: `statut « ${r.statut} » inconnu (${STATUTS.join(", ")})` });
    if (id && !/^CU-\d{1,5}$/.test(id)) return ignorees.push({ ligne, message: `ID « ${id} » au mauvais format (CU-001)` });
    if (id && idsPris.has(id)) return ignorees.push({ ligne, message: `${id} existe déjà dans le Backlog` });
    if (!id) {
      prochain += 1;
      id = `CU-${String(prochain).padStart(3, "0")}`;
    } else {
      prochain = Math.max(prochain, Number(id.slice(3)));
    }
    idsPris.add(id);
    valides.push({
      id,
      titre: titre.slice(0, 200),
      description: description.slice(0, 5000),
      domaine,
      statut,
      risque_ia_act_pressenti: (r.risque_ia_act_pressenti || "").trim(),
      doublon_de: (r.doublon_de || "").trim(),
    });
  });

  let importees = 0;
  if (valides.length) {
    try {
      importees = await importerFiches(valides);
    } catch (e) {
      ignorees.push({ ligne: 0, message: `Enregistrement interrompu : ${msg(e)}` });
    }
  }
  revalidatePath("/backlog");
  revalidatePath("/kanban");
  return { importees, ignorees };
}

/* ---------- Assistant de dépôt d'idée ---------- */


export type ResultatChat = { ok: true; tour: TourAssistant } | { ok: false; message: string };

/** Un tour de conversation : renvoie la prochaine question ou la fiche récapitulative. */
export async function chatAction(messages: MessageChat[]): Promise<ResultatChat> {
  await requireUser();
  if (!assistantConfigure()) return { ok: false, message: "L’assistant n’est pas encore configuré (clé OpenAI absente)." };
  if (!Array.isArray(messages) || messages.length === 0) return { ok: false, message: "Conversation vide." };
  const propres: MessageChat[] = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, LIMITE_CARACTERES) }));
  const nbPorteur = propres.filter((m) => m.role === "user").length;
  if (nbPorteur > LIMITE_MESSAGES)
    return { ok: false, message: "La conversation est trop longue : créez la fiche ou recommencez." };
  try {
    const cas = (await listFiches()).filter((f) => f.id).map((f) => ({ id: f.id, titre: f.titre }));
    return { ok: true, tour: await tourAssistant(propres, cas) };
  } catch (e) {
    return { ok: false, message: msg(e) };
  }
}

/** Crée la fiche validée par le porteur, puis lance la qualification n8n. */
export async function creerDepuisChatAction(fiche: FicheProposee) {
  await requireUser();
  const t = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const titre = t(fiche?.titre, 200);
  const gain = t(fiche?.gain_attendu, 1000);
  const description = [t(fiche?.description, 4000), gain ? `Gain attendu : ${gain}` : ""].filter(Boolean).join("\n\n");
  const domaine = t(fiche?.domaine, 60);
  const erreur = valider(titre, description, domaine);
  if (erreur) return { ok: false as const, message: erreur };

  let creee;
  try {
    creee = await creerFiche({
      titre,
      description,
      domaine,
      objectif: t(fiche.objectif, 2000),
      donnees_concernees: t(fiche.donnees_concernees, 2000),
      beneficiaires: t(fiche.beneficiaires, 2000),
    });
  } catch (e) {
    return { ok: false as const, message: `Fiche non enregistrée : ${msg(e)}` };
  }
  const q = await qualifier({ recId: creee.recId, titre, description, domaine });
  revalidatePath("/backlog");
  revalidatePath("/kanban");
  const texte = q.ok
    ? `Fiche ${creee.id} créée et qualifiée par l'IA.`
    : `Fiche ${creee.id} créée (statut Idée, À traiter). ${q.message}`;
  return { ok: true as const, url: `/fiches/${creee.recId}?${q.ok ? "ok" : "warn"}=${encodeURIComponent(texte)}` };
}
