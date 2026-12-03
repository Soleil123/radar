/**
 * Affiche un texte structuré en sections « ## Titre » et listes « - élément »
 * (format du PRD et de la mesure de valeur stockés dans Airtable).
 * Rendu en éléments React : aucun HTML n'est injecté.
 */
export function Sections({ texte, niveau = 3 }: { texte: string; niveau?: 3 | 4 }) {
  const blocs = texte.split(/\n(?=## )/).map((b) => b.trim()).filter(Boolean);
  const H = `h${niveau}` as "h3" | "h4";
  return (
    <div className="sections">
      {blocs.map((bloc, i) => {
        const lignes = bloc.split("\n");
        const titre = lignes[0].startsWith("## ") ? lignes.shift()!.slice(3) : null;
        const items = lignes.filter((l) => l.startsWith("- "));
        const paras = lignes.filter((l) => l.trim() && !l.startsWith("- "));
        return (
          <section key={i} className="section-doc">
            {titre && <H>{titre}</H>}
            {paras.map((p, j) => <p key={j}>{p}</p>)}
            {items.length > 0 && <ul>{items.map((it, j) => <li key={j}>{it.slice(2)}</li>)}</ul>}
          </section>
        );
      })}
    </div>
  );
}
