import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: "Radar · cas d’usage IA",
  description:
    "Transformer une idée de cas d’usage IA en fiche Backlog : doublons probables et pré-classement IA Act indicatif. Données fictives.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a className="skip" href="#contenu">Aller au contenu</a>
        <SiteHeader />
        <main className="wrap page" id="contenu">
          {children}
        </main>
        <footer className="wrap site-footer">
          <span>Radar · Formation MNH / Le Wagon · données fictives uniquement</span>
          <a href="#contenu">Retour en haut ↑</a>
        </footer>
      </body>
    </html>
  );
}
