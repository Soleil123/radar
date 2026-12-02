/**
 * Minimal RFC 4180 CSV parser: handles quoted fields, escaped quotes (""),
 * commas and newlines inside quotes, CRLF line endings and a UTF-8 BOM.
 * Also accepts ";" as separator (Excel in French locale) when detected in the header.
 */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] || "";
  const sep =
    (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === sep) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

const COLONNES = [
  "id",
  "titre",
  "description",
  "domaine",
  "statut",
  "risque_ia_act_pressenti",
  "doublon_de",
] as const;

const ALIASES: Record<string, string> = {
  titre: "titre", title: "titre", intitule: "titre",
  description: "description",
  domaine: "domaine", domain: "domaine",
  statut: "statut", status: "statut",
  id: "id", identifiant: "id",
  risque_ia_act_pressenti: "risque_ia_act_pressenti", risque: "risque_ia_act_pressenti", risque_ia_act: "risque_ia_act_pressenti",
  doublon_de: "doublon_de", doublon: "doublon_de",
};

export { COLONNES };

/** Transforme les lignes CSV en objets indexés par les colonnes du Backlog Radar. */
export function csvToRecords(rows: string[][]) {
  if (rows.length === 0) return { records: [], unknownColumns: [] as string[] };
  const norm = (h: string) =>
    h.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s-]+/g, "_");
  const keys = rows[0].map((h) => ALIASES[norm(h)] || null);
  const unknownColumns = rows[0].filter((_, i) => !keys[i]);
  const records = rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    keys.forEach((k, i) => {
      if (k) obj[k] = (r[i] ?? "").trim();
    });
    return obj;
  });
  return { records, unknownColumns };
}
