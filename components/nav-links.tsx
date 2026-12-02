"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/", label: "Accueil" },
  { href: "/idees/nouvelle", label: "Proposer une idée" },
  { href: "/backlog", label: "Backlog" },
  { href: "/kanban", label: "Kanban" },
  { href: "/import", label: "Import CSV" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale">
      {LIENS.map((l) => {
        const actif = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={actif ? "page" : undefined}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
