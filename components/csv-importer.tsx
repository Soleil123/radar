"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { importerAction, type ResultatImport } from "@/app/actions";
import { COLONNES, csvToRecords, parseCsv } from "@/lib/csv";

type Apercu = { nom: string; lignes: Record<string, string>[]; inconnues: string[] };

export function CsvImporter() {
  const [apercu, setApercu] = useState<Apercu | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [resultat, setResultat] = useState<ResultatImport | null>(null);
  const [pending, start] = useTransition();

  async function lire(e: React.ChangeEvent<HTMLInputElement>) {
    setApercu(null); setErreur(null); setResultat(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) return setErreur("Fichier trop volumineux (1 Mo maximum).");
    try {
      const { records, unknownColumns } = csvToRecords(parseCsv(await file.text()));
      if (!records.length) return setErreur("Aucune ligne de données : le fichier a-t-il une ligne d’en-tête suivie de données ?");
      const manque = ["titre", "description", "domaine"].filter((c) => !records.some((r) => c in r));
      if (manque.length) return setErreur(`Colonnes obligatoires absentes : ${manque.join(", ")}.`);
      setApercu({ nom: file.name, lignes: records, inconnues: unknownColumns });
    } catch {
      setErreur("Lecture impossible. Le fichier est-il bien un CSV ?");
    }
  }

  function importer() {
    if (!apercu) return;
    start(async () => {
      try {
        setResultat(await importerAction(apercu.lignes));
        setApercu(null);
      } catch (e) {
        setResultat({ importees: 0, ignorees: [{ ligne: 0, message: e instanceof Error ? e.message : "Import impossible" }] });
      }
    });
  }

  const cols = COLONNES.filter((c) => apercu?.lignes.some((r) => c in r));

  return (
    <div style={{ marginTop: "1.2rem" }}>
      <div className="commandes">
        <label>Fichier CSV <input type="file" accept=".csv,text/csv" onChange={lire} /></label>
      </div>
      {erreur && <p className="note erreur" role="alert">{erreur}</p>}

      {apercu && (
        <>
          <p>
            <strong>{apercu.nom}</strong> : {apercu.lignes.length} ligne(s) prête(s).
            {apercu.inconnues.length > 0 && <span className="muted"> Colonnes ignorées : {apercu.inconnues.join(", ")}.</span>}
          </p>
          <div className="table-wrap">
            <table>
              <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {apercu.lignes.slice(0, 8).map((r, i) => (
                  <tr key={i}>{cols.map((c) => <td key={c}>{r[c]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          {apercu.lignes.length > 8 && <p className="muted">Aperçu des 8 premières lignes.</p>}
          <button type="button" onClick={importer} disabled={pending}>
            {pending ? "Import en cours…" : `Importer ${apercu.lignes.length} fiche(s)`}
          </button>
        </>
      )}

      {resultat && (
        <div style={{ marginTop: "1rem" }}>
          {resultat.importees > 0 && (
            <p className="note" role="status">
              {resultat.importees} fiche(s) importée(s). <Link href="/backlog">Voir le Backlog</Link>
            </p>
          )}
          {resultat.importees === 0 && resultat.ignorees.length === 0 && <p className="note">Rien à importer.</p>}
          {resultat.ignorees.length > 0 && (
            <div className="note alerte" role="status">
              <strong>{resultat.ignorees.length} ligne(s) ignorée(s) :</strong>
              <ul>
                {resultat.ignorees.slice(0, 50).map((x, i) => (
                  <li key={i}>{x.ligne ? `Ligne ${x.ligne} : ` : ""}{x.message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
