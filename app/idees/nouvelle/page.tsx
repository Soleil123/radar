import type { Metadata } from "next";
import Link from "next/link";
import { proposerIdeeAction } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { DOMAINES } from "@/lib/types";
import { qualificationConfiguree } from "@/lib/n8n";
import { assistantConfigure, LIMITE_MESSAGES } from "@/lib/assistant";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { AssistantChat } from "@/components/assistant-chat";

export const maxDuration = 60;
export const metadata: Metadata = { title: "Proposer une idée" };

type SP = Promise<{ mode?: string; ok?: string; warn?: string; error?: string }>;

export default async function NouvelleIdee({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const ia = qualificationConfiguree();
  const assistant = assistantConfigure();
  const formulaire = !assistant || sp.mode === "formulaire";

  return (
    <section className="first">
      <p className="eyebrow">Porteur d’idée</p>
      <h1>Proposer une idée</h1>
      <p className="lead">
        {formulaire
          ? "Décrivez votre idée en quelques lignes. Elle sera enregistrée dans le Backlog, sans PRD."
          : "Répondez aux questions de l’assistant : il rédige avec vous le PRD et les indicateurs de valeur de votre idée, que vous validez avant le dépôt."}
      </p>
      <p className="muted">
        Les messages sont transmis à OpenAI pour générer les réponses, sans votre e-mail ni votre identifiant, et la
        conversation n’est pas conservée. N’indiquez aucune donnée personnelle réelle.{" "}
        <Link href="/confidentialite">En savoir plus</Link>.
      </p>
      {assistant ? (
        <p>
          {formulaire ? (
            <Link href="/idees/nouvelle">Revenir à l’assistant</Link>
          ) : (
            <Link href="/idees/nouvelle?mode=formulaire">Préférer le formulaire simple (sans PRD)</Link>
          )}
        </p>
      ) : (
        <p className="note alerte">L’assistant n’est pas disponible pour le moment : utilisez le formulaire ci-dessous.</p>
      )}
      {!ia && <p className="muted">Après le dépôt, la vérification des doublons et le pré-classement IA Act se feront dès que le workflow n8n sera branché.</p>}
      <Flash ok={sp.ok} warn={sp.warn} error={sp.error} />

      {formulaire ? (
        <form action={proposerIdeeAction} className="formulaire">
          <p className="muted">Tous les champs sont obligatoires.</p>
          <label htmlFor="f-titre">Titre de l’idée</label>
          <input id="f-titre" name="titre" required minLength={3} maxLength={200} aria-describedby="f-titre-aide" />
          <p id="f-titre-aide" className="aide">Exemple : Tri des mails de la boîte réclamations (3 à 200 caractères).</p>
          <label htmlFor="f-desc">Description</label>
          <textarea id="f-desc" name="description" required minLength={10} maxLength={5000} aria-describedby="f-desc-aide" />
          <p id="f-desc-aide" className="aide">Le besoin, les données utilisées, qui en bénéficie. Aucune donnée réelle.</p>
          <label htmlFor="f-dom">Domaine</label>
          <select id="f-dom" name="domaine" required defaultValue="">
            <option value="" disabled>Choisir un domaine</option>
            {DOMAINES.map((d) => <option key={d}>{d}</option>)}
          </select>
          <div className="actions">
            <SubmitButton pendingLabel="Dépôt en cours…">Déposer l’idée</SubmitButton>
          </div>
        </form>
      ) : (
        <AssistantChat limite={LIMITE_MESSAGES} />
      )}
    </section>
  );
}
