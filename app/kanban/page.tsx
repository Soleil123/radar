import Link from "next/link";
import { listFiches } from "@/lib/airtable";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kanban" };
import { Kanban } from "@/components/kanban";

export default async function KanbanPage() {
  await requireAdmin();
  const fiches = await listFiches();
  return (
    <section className="first">
      <p className="eyebrow">Pilote du portefeuille</p>
      <div className="actions" style={{ justifyContent: "space-between" }}>
        <h1>Kanban</h1>
        <Link className="button" href="/idees/nouvelle">+ Proposer une idée</Link>
      </div>
      <p className="muted">
        Glissez une carte d’une colonne à l’autre, ou utilisez la liste « Déplacer vers » de la carte. Le statut est
        enregistré directement dans Airtable.
      </p>
      <Kanban fiches={fiches} />
    </section>
  );
}
