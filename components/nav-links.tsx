"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PORTEUR = [
  { href: "/", label: "Mon tableau de bord" },
  { href: "/idees/nouvelle", label: "Proposer une idée" },
  { href: "/compte", label: "Mon compte" },
];
const PILOTE = [
  { href: "/pilotage", label: "Pilotage" },
  { href: "/backlog", label: "Backlog" },
  { href: "/kanban", label: "Kanban" },
  { href: "/import", label: "Import CSV" },
];

export function NavLinks({ admin }: { admin: boolean }) {
  const path = usePathname();
  const liens = admin ? [...PORTEUR.slice(0, 2), ...PILOTE, PORTEUR[2]] : PORTEUR;
  return (
    <nav aria-label="Navigation principale">
      <ul className="menu">
        {liens.map((l) => {
          const actif = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={actif ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
