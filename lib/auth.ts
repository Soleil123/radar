import "server-only";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Fiche } from "./types";

export type Utilisateur = { id: string; email: string; admin: boolean };

/** Adresses administrateur (pilote du portefeuille), séparées par des virgules dans ADMIN_EMAILS. */
function admins() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Utilisateur connecté, ou null. L'e-mail vient de la session Supabase vérifiée (jamais du navigateur). */
export async function utilisateurCourant(): Promise<Utilisateur | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const email = String(data.claims.email || "").toLowerCase();
  return { id: data.claims.sub as string, email, admin: Boolean(email) && admins().includes(email) };
}

/** Utilisateur connecté, sinon redirection vers la connexion. */
export async function requireUser(): Promise<Utilisateur> {
  const u = await utilisateurCourant();
  if (!u) redirect("/auth/login");
  return u;
}

/** Réservé au pilote du portefeuille : les autres reçoivent une page introuvable. */
export async function requireAdmin(): Promise<Utilisateur> {
  const u = await requireUser();
  if (!u.admin) notFound();
  return u;
}

/** Un porteur ne voit que ses fiches ; l'administrateur voit tout. */
export function peutVoir(u: Utilisateur, f: Fiche) {
  return u.admin || (Boolean(f.porteurId) && f.porteurId === u.id);
}
