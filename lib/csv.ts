/** Sérialise une cellule CSV, en neutralisant les formules (injection dans Excel). */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV au format attendu par Excel en français : point-virgule et marque UTF-8. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  return "﻿" + [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}
