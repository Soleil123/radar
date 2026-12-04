import { listFiches } from "@/lib/airtable";
import { requireAdmin } from "@/lib/auth";

const REC = /^rec[A-Za-z0-9]{14}$/;
const cell = (v: unknown) => {
  const t = String(v ?? "").replace(/\r?\n/g, " ");
  // Neutralise les formules à l'ouverture dans un tableur.
  const s = /^[=+\-@]/.test(t) ? `'${t}` : t;
  return `"${s.replace(/"/g, '""')}"`;
};

/** Export CSV de la sélection du Backlog (pilote uniquement). Pas d'e-mail de porteur exporté. */
export async function GET(req: Request) {
  await requireAdmin();
  const ids = new Set(new URL(req.url).searchParams.getAll("ids").filter((x) => REC.test(x)));
  const fiches = (await listFiches()).filter((f) => ids.size === 0 || ids.has(f.recId));
  const entetes = ["id", "titre", "description", "domaine", "statut", "risque_ia_act_pressenti", "doublon_de", "score_similarite", "traitement", "north_star"];
  const lignes = fiches.map((f) =>
    [f.id, f.titre, f.description, f.domaine, f.statut, f.risque, f.doublonDe, f.score ?? "", f.traitement, f.northStar].map(cell).join(","),
  );
  const csv = "﻿" + [entetes.join(","), ...lignes].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="radar-backlog-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
