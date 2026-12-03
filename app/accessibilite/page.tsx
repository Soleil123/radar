import type { Metadata } from "next";

export const metadata: Metadata = { title: "Déclaration d’accessibilité" };

export default function Accessibilite() {
  const c = process.env.CONTACT_EMAIL;
  return (
    <article className="first doc">
      <p className="eyebrow">RGAA 4.1</p>
      <h1>Déclaration d’accessibilité</h1>
      <p>
        Le porteur du projet Radar s’engage à rendre son application accessible, conformément à l’article 47 de la loi
        n° 2005-102 du 11 février 2005. Cette déclaration s’applique à l’application Radar · cas d’usage IA.
      </p>

      <h2>État de conformité</h2>
      <p>
        <strong>Radar est non conforme</strong> avec le référentiel général d’amélioration de l’accessibilité (RGAA) :
        aucun audit de conformité n’a encore été réalisé. L’application a été conçue en suivant les critères du RGAA, mais
        seul un audit permet de déclarer un taux de conformité.
      </p>

      <h2>Mesures mises en œuvre</h2>
      <ul>
        <li>Langue de la page déclarée, titre de page unique pour chaque écran, hiérarchie de titres cohérente.</li>
        <li>Lien d’évitement « Aller au contenu » et zones principales identifiées (en-tête, navigation, contenu, pied de page).</li>
        <li>Navigation complète au clavier, focus visible, cibles cliquables d’au moins 44 pixels.</li>
        <li>Champs de formulaire avec étiquette visible et aide associée ; messages d’erreur et de confirmation annoncés aux technologies d’assistance.</li>
        <li>Contrastes de texte d’au moins 4,5:1 ; les statuts ne sont jamais indiqués par la seule couleur.</li>
        <li>Conversation avec l’assistant annoncée au fil de l’eau ; réponses de l’assistant en langage simple.</li>
        <li>Kanban : le glisser-déposer a une alternative au clavier (liste « Déplacer vers » sur chaque carte).</li>
        <li>Respect de la préférence « réduire les animations » ; affichage lisible jusqu’à 200 % de zoom.</li>
      </ul>

      <h2>Contenus non accessibles connus</h2>
      <ul>
        <li>Le glisser-déposer du Kanban n’est pas utilisable au clavier : utilisez la liste « Déplacer vers ».</li>
        <li>Les pages de connexion reprennent des composants tiers dont l’accessibilité n’a pas été auditée.</li>
      </ul>

      <h2>Établissement de cette déclaration</h2>
      <p>
        Déclaration établie le 3 décembre 2026, sur la base d’une auto-évaluation. Technologies utilisées : HTML, CSS,
        JavaScript (Next.js). Aucun test avec des technologies d’assistance (lecteur d’écran, synthèse vocale) n’a encore
        été réalisé.
      </p>

      <h2>Retour d’information et contact</h2>
      <p>
        Si vous ne pouvez pas accéder à un contenu ou à un service, contactez{" "}
        {c ? <a href={`mailto:${c}`}>{c}</a> : "le responsable du projet"} pour être orienté vers une alternative
        accessible ou obtenir le contenu sous une autre forme.
      </p>

      <h2>Voies de recours</h2>
      <p>
        Si vous constatez un défaut d’accessibilité qui vous empêche d’accéder à un contenu ou à une fonctionnalité,
        que vous nous l’avez signalé et que vous n’avez pas obtenu de réponse satisfaisante, vous pouvez saisir le
        Défenseur des droits (<a href="https://formulaire.defenseurdesdroits.fr/">formulaire en ligne</a>) ou lui écrire :
        Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07.
      </p>
    </article>
  );
}
