import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const defaultUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: { default: "Radar · cas d’usage IA", template: "%s · Radar" },
  description:
    "Déposer une idée de cas d’usage IA avec son PRD et ses indicateurs de valeur, puis suivre son avancement. Données fictives.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a className="skip" href="#contenu">Aller au contenu</a>
        <SiteHeader />
        <main className="wrap page" id="contenu" tabIndex={-1}>
          {children}
        </main>
        <footer className="wrap site-footer" role="contentinfo">
          <p>Radar · projet de formation MNH / Le Wagon · données fictives uniquement</p>
          <nav aria-label="Informations légales">
            <ul className="menu">
              <li><Link href="/accessibilite">Accessibilité : non conforme (audit à réaliser)</Link></li>
              <li><Link href="/confidentialite">Données personnelles</Link></li>
              <li><Link href="/mentions-legales">Mentions légales</Link></li>
            </ul>
          </nav>
        </footer>
      </body>
    </html>
  );
}
