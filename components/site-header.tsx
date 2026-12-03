import Link from "next/link";
import { utilisateurCourant } from "@/lib/auth";
import { NavLinks } from "./nav-links";
import { LogoutButton } from "./logout-button";

export async function SiteHeader() {
  const u = await utilisateurCourant();
  return (
    <header className="bar" role="banner">
      <div className="wrap bar-inner">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true">R</span>Radar · cas d’usage IA
        </Link>
        {u ? <NavLinks admin={u.admin} /> : null}
        <div className="who">
          {u ? (
            <>
              <span>
                {u.email}
                {u.admin && <span className="role"> · pilote</span>}
              </span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/auth/login">Se connecter</Link>
          )}
        </div>
      </div>
    </header>
  );
}
