import { NextResponse } from "next/server";
import { utilisateurCourant } from "@/lib/auth";
import { listFichesPorteur } from "@/lib/airtable";

/** Droit d'accès et à la portabilité : export JSON des données du porteur connecté. */
export async function GET() {
  const u = await utilisateurCourant();
  if (!u) return NextResponse.json({ erreur: "Connexion requise" }, { status: 401 });
  const fiches = await listFichesPorteur(u.id);
  const corps = {
    exporte_le: new Date().toISOString(),
    compte: { identifiant: u.id, email: u.email, role: u.admin ? "pilote" : "porteur" },
    fiches: fiches.map((f) => ({
      id: f.id,
      titre: f.titre,
      domaine: f.domaine,
      description: f.description,
      objectif: f.objectif,
      donnees_concernees: f.donnees,
      beneficiaires: f.beneficiaires,
      prd: f.prd,
      mesure_valeur: f.mesureValeur,
      statut: f.statut,
      traitement: f.traitement,
      risque_ia_act_pressenti: f.risque,
      deposee_le: f.creeLe,
    })),
  };
  return new NextResponse(JSON.stringify(corps, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="radar-mes-donnees.json"',
      "Cache-Control": "no-store",
    },
  });
}
