import "server-only";

/**
 * Suppression d'un compte (droit à l'effacement, art. 17 RGPD).
 * Utilise la clé secrète Supabase, uniquement côté serveur (variable SUPABASE_SECRET_KEY).
 */
export async function supprimerCompte(userId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("suppression de compte non configurée sur le serveur");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error("identifiant invalide");
  const res = await fetch(`${url}/auth/v1/admin/users/${userId}`, {
    method: "DELETE",
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok && res.status !== 404) throw new Error(`Supabase ${res.status}`);
}
