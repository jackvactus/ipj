"use client";

import { SAMPLE_DATABASES, type SampleDatabaseKey } from "@/lib/content/databases";

/** Ce qu'utilise le bac à sable de l'API de sql.js (SQLite compilé en WebAssembly). */
export type QueryResult = { columns: string[]; values: (string | number | Uint8Array | null)[][] };

export type SqlDatabase = {
  exec: (sql: string) => QueryResult[];
  run: (sql: string) => void;
  getRowsModified: () => number;
  close: () => void;
};

type SqlJsStatic = { Database: new () => SqlDatabase };

declare global {
  interface Window {
    initSqlJs?: (config: { locateFile: (file: string) => string }) => Promise<SqlJsStatic>;
  }
}

let engine: Promise<SqlJsStatic> | null = null;

/** Charge SQLite une seule fois, depuis public/sql (copié à l'installation). */
function loadEngine(): Promise<SqlJsStatic> {
  if (engine) return engine;
  engine = new Promise<SqlJsStatic>((resolve, reject) => {
    const start = () => {
      window.initSqlJs!({ locateFile: (file) => `/sql/${file}` }).then(resolve, reject);
    };
    if (window.initSqlJs) return start();
    const script = document.createElement("script");
    script.src = "/sql/sql-wasm.js";
    script.async = true;
    script.onload = start;
    script.onerror = () => reject(new Error("Le moteur SQLite n'a pas pu être chargé."));
    document.head.appendChild(script);
  }).catch((error) => {
    // Un échec (réseau coupé) ne doit pas empêcher un nouvel essai.
    engine = null;
    throw error;
  });
  return engine;
}

/** Une base neuve, remplie avec les données d'exemple du cours. */
export async function openSampleDatabase(key: SampleDatabaseKey): Promise<SqlDatabase> {
  const SQL = await loadEngine();
  const db = new SQL.Database();
  db.run(SAMPLE_DATABASES[key].sql);
  return db;
}

/** Messages de SQLite traduits en français, avec un conseil quand c'est possible. */
export function explainSqlError(raw: string): string {
  const message = raw.replace(/^Error:\s*/, "");
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/no such table: ([\w.]+)/i, (m) => `La table « ${m[1]} » n'existe pas. Vérifiez son nom dans la liste des tables.`],
    [/no such column: ([\w.]+)/i, (m) => `La colonne « ${m[1]} » n'existe pas dans les tables de la requête.`],
    [/ambiguous column name: ([\w.]+)/i, (m) => `Le nom de colonne « ${m[1]} » est ambigu : il existe dans plusieurs tables. Précisez la table, par exemple Table.${m[1]}.`],
    [/near "(.*?)": syntax error/i, (m) => `Erreur de syntaxe près de « ${m[1]} ». Vérifiez l'ordre des clauses et les virgules.`],
    [/incomplete input/i, () => "La requête est incomplète : vérifiez les parenthèses et les apostrophes."],
    [/unrecognized token: "(.*?)"/i, (m) => `Symbole non reconnu : ${m[1]}. Une apostrophe n'est peut-être pas refermée.`],
    [/misuse of aggregate/i, () => "Fonction d'agrégation mal placée : pour filtrer sur un agrégat, utilisez HAVING après GROUP BY, pas WHERE."],
    [/FOREIGN KEY constraint failed/i, () => "Contrainte référentielle violée : la clé étrangère doit désigner une clé primaire qui existe."],
    [/UNIQUE constraint failed: ([\w.]+)/i, (m) => `Contrainte d'unicité violée : la valeur de ${m[1]} existe déjà.`],
    [/NOT NULL constraint failed: ([\w.]+)/i, (m) => `La colonne ${m[1]} ne peut pas être vide (contrainte NOT NULL).`],
    [/SELECTs to the left and right of (\w+) do not have the same number of result columns/i, (m) => `Les deux requêtes reliées par ${m[1]} doivent renvoyer le même nombre de colonnes.`],
    [/a GROUP BY clause is required before HAVING/i, () => "HAVING filtre des groupes : il faut un GROUP BY avant."],
  ];
  for (const [pattern, explain] of rules) {
    const match = message.match(pattern);
    if (match) return explain(match);
  }
  return `Erreur SQLite : ${message}`;
}

/** Formate une cellule de résultat pour l'affichage. */
export function formatCell(value: QueryResult["values"][number][number]): string {
  if (value === null) return "NULL";
  if (value instanceof Uint8Array) return `[${value.length} octets]`;
  if (typeof value === "number" && !Number.isInteger(value)) {
    return value.toLocaleString("fr-FR", { maximumFractionDigits: 10, useGrouping: false });
  }
  return String(value);
}
