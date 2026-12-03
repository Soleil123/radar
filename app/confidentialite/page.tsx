import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Données personnelles" };

const contact = () => process.env.CONTACT_EMAIL || "le responsable du projet";

export default function Confidentialite() {
  const c = contact();
  const mail = c.includes("@") ? <a href={`mailto:${c}`}>{c}</a> : c;
  return (
    <article className="first doc">
      <p className="eyebrow">RGPD</p>
      <h1>Données personnelles</h1>
      <p className="lead">
        Radar est un démonstrateur réalisé dans le cadre de la formation Le Wagon « AI Product Builder ». Il manipule
        uniquement des cas d’usage fictifs d’une mutuelle fictive.
      </p>

      <h2>Responsable du traitement</h2>
      <p>Le porteur du projet de formation Radar, joignable à l’adresse {mail}.</p>

      <h2>Données traitées et finalités</h2>
      <div className="table-wrap">
        <table>
          <caption>Données collectées, finalité et durée de conservation</caption>
          <thead>
            <tr><th scope="col">Données</th><th scope="col">Pourquoi</th><th scope="col">Durée de conservation</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">Adresse e-mail et mot de passe (chiffré)</th><td>Vous connecter, vous identifier comme porteur, permettre au pilote de vous recontacter</td><td>Jusqu’à la suppression de votre compte</td></tr>
            <tr><th scope="row">Identifiant technique de compte</th><td>Relier vos idées à votre compte et afficher votre tableau de bord</td><td>Jusqu’à la suppression de votre compte ; retiré des fiches ensuite</td></tr>
            <tr><th scope="row">Contenu des idées (PRD, indicateurs)</th><td>Instruire le portefeuille de cas d’usage IA</td><td>Durée du démonstrateur ; anonymisé ou supprimé si vous supprimez votre compte</td></tr>
            <tr><th scope="row">Messages échangés avec l’assistant</th><td>Rédiger le PRD avec vous</td><td>Non conservés par Radar</td></tr>
            <tr><th scope="row">Cookies de session</th><td>Maintenir votre connexion</td><td>Durée de la session</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Base légale : l’intérêt légitime à gérer un portefeuille de cas d’usage IA et à démontrer l’outil. Seules les
        données nécessaires sont collectées : pas de nom, pas de téléphone, pas de mesure d’audience.
      </p>

      <h2>Cookies</h2>
      <p>
        Radar n’utilise que des cookies strictement nécessaires à la connexion. Ils ne nécessitent pas votre
        consentement : aucun bandeau n’est donc affiché. Aucun cookie publicitaire ni de mesure d’audience.
      </p>

      <h2>Destinataires et sous-traitants</h2>
      <ul>
        <li>Le pilote du portefeuille (administrateur) voit toutes les fiches et l’e-mail de leur porteur ; un porteur ne voit que ses propres fiches.</li>
        <li><strong>Supabase</strong> : comptes et connexion, hébergés dans l’Union européenne (Irlande).</li>
        <li><strong>Airtable</strong> : stockage des fiches, aux États-Unis.</li>
        <li><strong>Vercel</strong> : hébergement de l’application.</li>
        <li><strong>OpenAI</strong> : génération des réponses de l’assistant et pré-classement IA Act, aux États-Unis. Seuls le texte de la conversation et les titres des fiches sont transmis, sans e-mail ni identifiant. Selon ses conditions d’utilisation de l’API, OpenAI n’utilise pas ces données pour entraîner ses modèles et peut les conserver jusqu’à 30 jours pour détecter les abus.</li>
        <li><strong>n8n</strong> : orchestration de la qualification des fiches.</li>
      </ul>
      <p>
        Les transferts hors de l’Union européenne s’appuient sur les garanties proposées par ces prestataires
        (clauses contractuelles types de la Commission européenne ou cadre de protection des données UE–États-Unis).
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous disposez des droits d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité.
        Depuis <Link href="/compte">Mon compte</Link>, vous pouvez télécharger vos données et supprimer votre compte. Vous
        pouvez modifier une idée tant qu’elle est au statut « Idée ». Pour toute autre demande : {mail}. Vous pouvez aussi
        adresser une réclamation à la CNIL (<a href="https://www.cnil.fr/fr/plaintes">cnil.fr/fr/plaintes</a>).
      </p>

      <h2>Sécurité</h2>
      <p>
        Connexion chiffrée (HTTPS), mots de passe gérés par Supabase, clés d’accès aux services conservées uniquement
        côté serveur, accès aux fiches vérifié à chaque requête selon votre rôle.
      </p>
      <p className="muted">Dernière mise à jour : 3 décembre 2026.</p>
    </article>
  );
}
