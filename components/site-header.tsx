import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NavLinks } from "./nav-links";
import { LogoutButton } from "./logout-button";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims?.email as string) || "";
  return (
    <header className="bar">
      <div className="wrap bar-inner">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true">R</span>Radar · cas d’usage IA
        </Link>
        {email ? <NavLinks /> : null}
        <div className="who">
          {email ? (
            <>
              <span>{email}</span>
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
