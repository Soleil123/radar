import { proposerIdeeAction } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { DOMAINES } from "@/lib/types";
import { qualificationConfiguree } from "@/lib/n8n";
import { Flash, type FlashParams } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";

export const maxDuration = 60;

export default async function NouvelleIdee({ searchParams }: { searchParams: FlashParams }) {
  await requireUser();
  const sp = await searchParams;
  const ia = qualificationConfiguree();
  return (
    <section className="first">
      <p className="eyebrow">Porteur d’idée</p>
      <h1>Proposer une idée</h1>
      <p className="lead">
        Décrivez votre idée avec vos mots. Elle sera enregistrée dans le Backlog
        {ia ? ", puis structurée par l’IA, comparée aux cas existants et pré-classée IA Act." : "."}
      </p>
      {!ia && (
        <p className="note alerte">
          La qualification IA n’est pas encore branchée : la fiche sera créée « À traiter » et pourra être
          qualifiée plus tard depuis sa page.
        </p>
      )}
      <Flash {...sp} />
      <form action={proposerIdeeAction} className="formulaire">
        <label>
          Titre de l’idée *
          <input name="titre" required minLength={3} maxLength={200} placeholder="Ex. Tri des mails de la boîte réclamations" />
        </label>
        <label>
          Description *
          <span className="aide">Le besoin, les données utilisées, qui en bénéficie. N’indiquez aucune donnée réelle.</span>
          <textarea name="description" required minLength={10} maxLength={5000} />
        </label>
        <label>
          Domaine *
          <select name="domaine" required defaultValue="">
            <option value="" disabled>Choisir…</option>
            {DOMAINES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <div className="actions">
          <SubmitButton pendingLabel={ia ? "Création et qualification en cours (jusqu’à 1 min)…" : "Création…"}>
            Créer la fiche
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}
