import Link from "next/link";
import { listFiches } from "@/lib/airtable";
import { requireUser } from "@/lib/auth";
import { Kanban } from "@/components/kanban";

export default async function KanbanPage() {
  await requireUser();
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
