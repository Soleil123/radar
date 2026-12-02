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
          ? "Décrivez votre idée avec vos mots. Elle sera enregistrée dans le Backlog."
          : "Décrivez votre idée à l’assistant : il vous pose quelques questions pour préciser le besoin, puis vous propose une fiche à valider."}
        {ia ? " Elle sera ensuite comparée aux cas existants et pré-classée au regard de l’IA Act." : ""}
      </p>

      {assistant ? (
        <p className="onglets">
          {formulaire ? (
            <Link href="/idees/nouvelle">← Revenir à l’assistant</Link>
          ) : (
            <Link href="/idees/nouvelle?mode=formulaire">Préférer le formulaire classique</Link>
          )}
        </p>
      ) : (
        <p className="note alerte">
          L’assistant conversationnel n’est pas encore configuré (clé OpenAI à ajouter dans Vercel). En attendant,
          utilisez le formulaire ci-dessous.
        </p>
      )}
      {!ia && (
        <p className="muted">
          Qualification IA (doublons, IA Act) pas encore branchée : la fiche sera créée « À traiter ».
        </p>
      )}
      <Flash ok={sp.ok} warn={sp.warn} error={sp.error} />

      {formulaire ? (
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
      ) : (
        <AssistantChat limite={LIMITE_MESSAGES} />
      )}
    </section>
  );
}
