import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listFichesPorteur } from "@/lib/airtable";
import { supprimerCompteAction } from "@/app/actions";
import { Flash, type FlashParams } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Mon compte et mes données" };

export default async function Compte({ searchParams }: { searchParams: FlashParams }) {
  const u = await requireUser();
  const sp = await searchParams;
  const fiches = await listFichesPorteur(u.id);
  const idees = fiches.filter((f) => f.statut === "Idée").length;

  return (
    <section className="first">
      <p className="eyebrow">RGPD</p>
      <h1>Mon compte et mes données</h1>
      <Flash {...sp} />

      <h2>Ce que Radar conserve sur vous</h2>
      <dl className="donnees">
        <dt>Adresse e-mail</dt><dd>{u.email}</dd>
        <dt>Rôle</dt><dd>{u.admin ? "Pilote du portefeuille (administrateur)" : "Porteur d’idée"}</dd>
        <dt>Idées déposées</dt><dd>{fiches.length} fiche(s), dont {idees} au statut « Idée »</dd>
        <dt>Conversations avec l’assistant</dt><dd>Non conservées</dd>
      </dl>

      <h2>Récupérer mes données</h2>
      <p>
        Téléchargez un fichier JSON contenant votre compte et toutes les fiches que vous avez déposées (droit d’accès et
        droit à la portabilité).
      </p>
      <p><a className="button secondaire" href="/compte/export" download>Télécharger mes données (JSON)</a></p>

      <h2>Mot de passe</h2>
      <p><Link href="/auth/forgot-password">Recevoir un lien pour changer mon mot de passe</Link></p>

      <h2>Supprimer mon compte</h2>
      <p>
        Votre compte de connexion est supprimé définitivement. Vos fiches sont soit anonymisées (elles restent dans le
        portefeuille sans votre e-mail), soit supprimées si elles sont encore au statut « Idée ».
      </p>
      <form action={supprimerCompteAction} className="formulaire">
        <fieldset>
          <legend>Que faire de mes idées encore au statut « Idée » ?</legend>
          <label className="case"><input type="radio" name="supprimer_idees" value="non" defaultChecked /> Les garder dans le portefeuille, anonymisées</label>
          <label className="case"><input type="radio" name="supprimer_idees" value="oui" /> Les supprimer ({idees})</label>
        </fieldset>
        <label htmlFor="confirmation">Pour confirmer, saisissez le mot SUPPRIMER</label>
        <input id="confirmation" name="confirmation" required autoComplete="off" aria-describedby="conf-aide" />
        <p id="conf-aide" className="aide">Cette action est définitive.</p>
        <div className="actions">
          <SubmitButton className="danger" pendingLabel="Suppression…">Supprimer définitivement mon compte</SubmitButton>
        </div>
      </form>
    </section>
  );
}
