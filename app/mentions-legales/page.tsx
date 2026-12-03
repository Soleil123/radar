import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegales() {
  const c = process.env.CONTACT_EMAIL;
  return (
    <article className="first doc">
      <h1>Mentions légales</h1>
      <h2>Éditeur</h2>
      <p>
        Radar est un démonstrateur non commercial réalisé dans le cadre de la formation Le Wagon « AI Product Builder ».
        Contact : {c ? <a href={`mailto:${c}`}>{c}</a> : "le responsable du projet"}.
      </p>
      <h2>Hébergement</h2>
      <p>Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis.</p>
      <h2>Contenus</h2>
      <p>
        Les cas d’usage présentés sont fictifs. Le pré-classement IA Act proposé par l’application est indicatif et n’a
        pas valeur d’avis juridique.
      </p>
      <p>
        Voir aussi : <Link href="/confidentialite">Données personnelles</Link> ·{" "}
        <Link href="/accessibilite">Déclaration d’accessibilité</Link>.
      </p>
    </article>
  );
}
