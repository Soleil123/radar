"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { peutVoir, requireAdmin, requireUser } from "@/lib/auth";
import {
  assertRecId,
  creerFiche,
  effacerPorteur,
  getFiche,
  importerFiches,
  modifierFiches,
  listFiches,
  modifierFiche,
  type LigneImport,
} from "@/lib/airtable";
import { STATUTS, DOMAINES, type Statut } from "@/lib/types";
import { qualifier } from "@/lib/n8n";
import {
  assistantConfigure,
  prdTexte,
  tourAssistant,
  valeurTexte,
  LIMITE_CARACTERES,
  LIMITE_MESSAGES,
  type FicheProposee,
  type MessageChat,
  type TourAssistant,
} from "@/lib/assistant";
import { supprimerCompte } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function retour(path: string, kind: "ok" | "error" | "warn", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}
const msg = (e: unknown) => (e instanceof Error ? e.message : "Erreur inconnue");

function valider(titre: string, description: string, domaine: string) {
  if (titre.length < 3) return "Le titre doit faire au moins 3 caractères.";
  if (titre.length > 200) return "Le titre doit faire moins de 200 caractères.";
  if (description.length < 10) return "Décrivez l’idée en quelques phrases (10 caractères minimum).";
  if (description.length > 5000) return "La description est trop longue (5 000 caractères maximum).";
  if (!(DOMAINES as readonly string[]).includes(domaine)) return "Choisissez un domaine dans la liste.";
  return null;
}

/** Fiche accessible à l'utilisateur courant, sinon erreur (on ne révèle pas son existence). */
async function ficheAutorisee(recId: string) {
  const u = await requireUser();
  assertRecId(recId);
  const f = await getFiche(recId);
  if (!f || !peutVoir(u, f)) throw new Error("Fiche introuvable.");
  return { u, f };
}

/* ---------- Dépôt par formulaire (repli) ---------- */

export async function proposerIdeeAction(fd: FormData) {
  const u = await requireUser();
  const titre = String(fd.get("titre") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const domaine = String(fd.get("domaine") || "").trim();
  const erreur = valider(titre, description, domaine);
  if (erreur) retour("/idees/nouvelle?mode=formulaire", "error", erreur);

  let recId = "";
  let id = "";
  let echec: string | null = null;
  try {
    const f = await creerFiche({ titre, description, domaine, porteur_id: u.id, porteur_email: u.email });
    recId = f.recId;
    id = f.id;
  } catch (e) {
    echec = msg(e);
  }
  if (echec) retour("/idees/nouvelle?mode=formulaire", "error", `Fiche non enregistrée : ${echec}`);

  const q = await qualifier({ recId, titre, description, domaine });
  revalidatePath("/");
  if (q.ok) retour(`/fiches/${recId}`, "ok", `Fiche ${id} déposée et qualifiée.`);
  retour(`/fiches/${recId}`, "warn", `Fiche ${id} déposée (À traiter). ${q.message}`);
}

/* ---------- Qualification n8n à la demande ---------- */

export async function qualifierAction(fd: FormData) {
  const recId = String(fd.get("recId") || "");
  let fiche;
  try {
    fiche = (await ficheAutorisee(recId)).f;
  } catch {
    retour("/", "error", "Fiche introuvable.");
  }
  const q = await qualifier({ recId, titre: fiche.titre, description: fiche.description, domaine: fiche.domaine });
  revalidatePath(`/fiches/${recId}`);
  if (q.ok) retour(`/fiches/${recId}`, "ok", "Qualification terminée : doublons et pré-classement IA Act mis à jour.");
  retour(`/fiches/${recId}`, q.raison === "non-configure" ? "warn" : "error", q.message);
}

/* ---------- Modifier une fiche ---------- */

export async function modifierFicheAction(fd: FormData) {
  const recId = String(fd.get("recId") || "");
  const path = `/fiches/${recId}`;
  let u, f;
  try {
    ({ u, f } = await ficheAutorisee(recId));
  } catch {
    retour("/", "error", "Fiche introuvable.");
  }
  // Le porteur peut corriger son idée tant qu'elle n'est pas prise en charge ; le statut reste au pilote.
  if (!u.admin && f.statut !== "Idée") retour(path, "error", "Cette fiche est prise en charge : contactez le pilote pour la modifier.");
  const titre = String(fd.get("titre") || "").trim();
  const description = String(fd.get("description") || "").trim();
  const domaine = String(fd.get("domaine") || "").trim();
  const statut = u.admin ? String(fd.get("statut") || "").trim() : undefined;
  const erreur = valider(titre, description, domaine);
  if (erreur) retour(path, "error", erreur);
  if (statut !== undefined && !(STATUTS as readonly string[]).includes(statut)) retour(path, "error", "Statut inconnu.");
  let echec: string | null = null;
  try {
    await modifierFiche(recId, { titre, description, domaine, ...(statut ? { statut } : {}) });
  } catch (e) {
    echec = msg(e);
  }
  if (echec) retour(path, "error", `Modification non enregistrée : ${echec}`);
  revalidatePath(path);
  retour(path, "ok", "Fiche mise à jour.");
}

/* ---------- Kanban (pilote) ---------- */

export async function changerStatutAction(recId: string, statut: string) {
  await requireAdmin();
  assertRecId(recId);
  if (!(STATUTS as readonly string[]).includes(statut)) return { ok: false as const, message: "Statut inconnu." };
  try {
    await modifierFiche(recId, { statut: statut as Statut });
    revalidatePath("/kanban");
    revalidatePath("/backlog");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: msg(e) };
  }
}

/* ---------- Actions groupées sur le Backlog (pilote) ---------- */

const REC = /^rec[A-Za-z0-9]{14}$/;
const MAX_QUALIF = 20;

/** Retour vers le Backlog en conservant les filtres (chaîne de requête validée). */
function retourBacklog(fd: FormData, kind: "ok" | "error" | "warn", message: string): never {
  const q = String(fd.get("filtres") || "");
  const propre = new URLSearchParams(q);
  ["ok", "warn", "error"].forEach((k) => propre.delete(k));
  const qs = propre.toString();
  retour(`/backlog${qs ? `?${qs}` : ""}`, kind, message);
}

export async function actionGroupeeAction(fd: FormData) {
  await requireAdmin();
  const ids = [...new Set(fd.getAll("ids").map(String).filter((x) => REC.test(x)))].slice(0, 200);
  const action = String(fd.get("action") || "");
  if (ids.length === 0) retourBacklog(fd, "warn", "Sélectionnez au moins une fiche.");
  if (!action) retourBacklog(fd, "warn", "Choisissez une action à appliquer.");

  if (action.startsWith("statut:")) {
    const statut = action.slice(7);
    if (!(STATUTS as readonly string[]).includes(statut)) retourBacklog(fd, "error", "Statut inconnu.");
    try {
      await modifierFiches(ids, { statut });
    } catch (e) {
      retourBacklog(fd, "error", msg(e));
    }
    revalidatePath("/backlog");
    revalidatePath("/kanban");
    revalidatePath("/pilotage");
    retourBacklog(fd, "ok", `${ids.length} fiche(s) passée(s) au statut « ${statut} ».`);
  }

  if (action === "a-traiter") {
    try {
      await modifierFiches(ids, { traitement: "À traiter" });
    } catch (e) {
      retourBacklog(fd, "error", msg(e));
    }
    revalidatePath("/backlog");
    retourBacklog(fd, "ok", `${ids.length} fiche(s) remise(s) « à traiter ».`);
  }

  if (action === "qualifier") {
    if (ids.length > MAX_QUALIF)
      retourBacklog(fd, "warn", `Qualification limitée à ${MAX_QUALIF} fiches à la fois : réduisez la sélection.`);
    const toutes = await listFiches();
    const cibles = toutes.filter((f) => ids.includes(f.recId));
    let ok = 0;
    const erreurs: string[] = [];
    // 4 appels en parallèle : n8n met environ 4 secondes par fiche.
    for (let i = 0; i < cibles.length; i += 4) {
      const lot = cibles.slice(i, i + 4);
      const res = await Promise.all(
        lot.map((f) => qualifier({ recId: f.recId, titre: f.titre, description: f.description, domaine: f.domaine })),
      );
      res.forEach((r, k) => (r.ok ? ok++ : erreurs.push(`${lot[k].id || lot[k].recId} : ${r.message}`)));
      if (res.some((r) => !r.ok && r.raison === "non-configure")) break;
    }
    revalidatePath("/backlog");
    revalidatePath("/pilotage");
    if (erreurs.length === 0) retourBacklog(fd, "ok", `${ok} fiche(s) qualifiée(s) : doublons et pré-classement IA Act mis à jour.`);
    retourBacklog(fd, ok ? "warn" : "error", `${ok} fiche(s) qualifiée(s), ${erreurs.length} en échec. ${erreurs[0]}`);
  }

  retourBacklog(fd, "error", "Action inconnue.");
}

/* ---------- Import CSV (pilote) ---------- */

export type ResultatImport = { importees: number; ignorees: { ligne: number; message: string }[] };

const STATUT_ALIAS: Record<string, Statut> = {
  idee: "Idée", "idée": "Idée", "en cours": "En cours", livre: "Livré", "livré": "Livré", rejete: "Rejeté", "rejeté": "Rejeté",
};

export async function importerAction(lignes: Record<string, string>[]): Promise<ResultatImport> {
  await requireAdmin();
  if (!Array.isArray(lignes) || lignes.length === 0)
    return { importees: 0, ignorees: [{ ligne: 0, message: "Le fichier ne contient aucune ligne." }] };
  if (lignes.length > 500) return { importees: 0, ignorees: [{ ligne: 0, message: "500 lignes maximum par import." }] };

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
    const statut = STATUT_ALIAS[(r.statut || "Idée").trim().toLowerCase()];
    if (!titre) return ignorees.push({ ligne, message: "titre manquant" });
    if (!description) return ignorees.push({ ligne, message: "description manquante" });
    if (!domaine) return ignorees.push({ ligne, message: "domaine manquant" });
    if (!statut) return ignorees.push({ ligne, message: `statut « ${r.statut} » inconnu (${STATUTS.join(", ")})` });
    if (id && !/^CU-\d{1,5}$/.test(id)) return ignorees.push({ ligne, message: `ID « ${id} » au mauvais format (CU-001)` });
    if (id && idsPris.has(id)) return ignorees.push({ ligne, message: `${id} existe déjà dans le Backlog` });
    if (!id) {
      prochain += 1;
      id = `CU-${String(prochain).padStart(3, "0")}`;
    } else prochain = Math.max(prochain, Number(id.slice(3)));
    idsPris.add(id);
    valides.push({
      id, titre: titre.slice(0, 200), description: description.slice(0, 5000), domaine, statut,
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

/* ---------- Assistant de dépôt ---------- */

export type ResultatChat = { ok: true; tour: TourAssistant } | { ok: false; message: string };

export async function chatAction(messages: MessageChat[], ficheCourante?: FicheProposee | null, forcer = false): Promise<ResultatChat> {
  await requireUser();
  if (!assistantConfigure()) return { ok: false, message: "L’assistant n’est pas encore configuré." };
  if (!Array.isArray(messages) || messages.length === 0) return { ok: false, message: "Conversation vide." };
  const propres: MessageChat[] = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? LIMITE_CARACTERES : 4000) }));
  if (propres.filter((m) => m.role === "user").length > LIMITE_MESSAGES)
    return { ok: false, message: "La conversation est trop longue : créez la fiche ou recommencez." };
  try {
    const cas = (await listFiches()).filter((f) => f.id).map((f) => ({ id: f.id, titre: f.titre }));
    return { ok: true, tour: await tourAssistant(propres, cas, ficheCourante && typeof ficheCourante === "object" ? ficheCourante : null, forcer === true) };
  } catch (e) {
    return { ok: false, message: msg(e) };
  }
}

/** Crée la fiche validée par le porteur (PRD + mesure de valeur), puis lance la qualification n8n. */
export async function creerDepuisChatAction(fiche: FicheProposee) {
  const u = await requireUser();
  const t = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const titre = t(fiche?.titre, 200);
  const description = t(fiche?.description, 4000);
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
      prd: prdTexte(fiche),
      mesure_valeur: valeurTexte(fiche),
      north_star: t(fiche.valeur?.north_star, 300),
      porteur_id: u.id,
      porteur_email: u.email,
    });
  } catch (e) {
    return { ok: false as const, message: `Fiche non enregistrée : ${msg(e)}` };
  }
  const q = await qualifier({ recId: creee.recId, titre, description, domaine });
  revalidatePath("/");
  const texte = q.ok
    ? `Fiche ${creee.id} déposée et qualifiée.`
    : `Fiche ${creee.id} déposée avec son PRD (À traiter). ${q.message}`;
  return { ok: true as const, url: `/fiches/${creee.recId}?${q.ok ? "ok" : "warn"}=${encodeURIComponent(texte)}` };
}

/* ---------- RGPD : suppression du compte ---------- */

export async function supprimerCompteAction(fd: FormData) {
  const u = await requireUser();
  if (String(fd.get("confirmation") || "").trim().toUpperCase() !== "SUPPRIMER")
    retour("/compte", "error", "Pour confirmer, saisissez SUPPRIMER dans le champ prévu.");
  const supprimerIdees = fd.get("supprimer_idees") === "oui";
  let echec: string | null = null;
  try {
    await effacerPorteur(u.id, supprimerIdees);
    await supprimerCompte(u.id);
  } catch (e) {
    echec = msg(e);
  }
  if (echec) retour("/compte", "error", `Suppression impossible : ${echec}. Contactez le responsable du traitement.`);
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/?ok=" + encodeURIComponent("Votre compte a été supprimé et vos données effacées ou anonymisées."));
}
