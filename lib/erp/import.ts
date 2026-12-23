import { columnLabel, VALUE_LABELS } from "./labels";
import { columnsOf, displayOf, formColumns, RESOURCES, type Column } from "./resources";

/**
 * Importation de données : lecture (CSV, JSON, export SQL), correspondance des
 * colonnes avec la table cible, validation ligne par ligne. Ce module est pur :
 * il tourne dans le navigateur (aperçu) et sur le serveur (contrôle final).
 */

export type ImportField = {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "datetime" | "boolean" | "email" | "list";
  required: boolean;
  options?: string[];
  /** Table liée : la valeur saisie est un nom (classe, matière...) retrouvé en base. */
  ref?: string;
  synonyms?: string[];
};

export type ImportTarget = {
  key: string;
  label: string;
  group: string;
  description: string;
  cap: string[];
  fields: ImportField[];
  /** Colonne qui ne doit pas apparaître deux fois dans le fichier. */
  unique?: string;
};

export type Table = { headers: string[]; rows: string[][] };
export type Mapping = Record<string, string | null>; // champ cible -> en-tête source
export type RowIssue = { field: string; message: string };
export type CheckedRow = { line: number; values: Record<string, unknown>; issues: RowIssue[] };

const PERSON: ImportField[] = [
  { name: "family_name", label: "Nom de famille", type: "text", required: true, synonyms: ["nom", "nom de famille", "last name", "surname", "lastname"] },
  { name: "given_names", label: "Prénoms", type: "text", required: true, synonyms: ["prenom", "prenoms", "first name", "firstname", "given name"] },
  { name: "sex", label: "Sexe", type: "list", required: false, options: ["M", "F"], synonyms: ["genre", "gender", "sexe"] },
  { name: "birth_date", label: "Date de naissance", type: "date", required: false, synonyms: ["ne le", "nee le", "date naissance", "naissance", "birthdate", "dob"] },
  { name: "birth_place", label: "Lieu de naissance", type: "text", required: false, synonyms: ["lieu naissance", "ne a", "birthplace"] },
  { name: "nationality", label: "Nationalité", type: "text", required: false, synonyms: ["nationalite", "nationality"] },
  { name: "address", label: "Adresse", type: "text", required: false, synonyms: ["adresse", "quartier"] },
  { name: "city", label: "Ville", type: "text", required: false, synonyms: ["ville", "city", "localite"] },
  { name: "phone", label: "Téléphone", type: "text", required: false, synonyms: ["telephone", "tel", "phone", "contact", "mobile"] },
  { name: "email", label: "E-mail", type: "email", required: false, synonyms: ["email", "e-mail", "mail", "courriel"] },
];

const STUDENTS: ImportTarget = {
  key: "eleves", label: "Étudiants (avec inscription en classe)", group: "Scolarité", cap: ["students.manage"],
  description: "Crée la fiche de l'étudiant, l'inscrit dans sa classe pour l'année en cours et rattache son responsable légal.",
  fields: [
    ...PERSON,
    { name: "class", label: "Classe", type: "text", required: true, ref: "classes", synonyms: ["classe", "class", "salle de classe", "niveau classe"] },
    { name: "previous_school", label: "École précédente", type: "text", required: false, synonyms: ["ecole precedente", "ancienne ecole", "etablissement precedent"] },
    { name: "guardian_name", label: "Responsable légal", type: "text", required: false, synonyms: ["parent", "tuteur", "responsable", "nom du parent", "pere", "mere"] },
    { name: "guardian_relationship", label: "Lien du responsable", type: "list", required: false, options: ["father", "mother", "guardian", "other"], synonyms: ["lien", "lien de parente", "relation"] },
    { name: "guardian_phone", label: "Téléphone du responsable", type: "text", required: false, synonyms: ["telephone parent", "tel parent", "contact parent", "telephone du responsable"] },
    { name: "guardian_email", label: "E-mail du responsable", type: "email", required: false, synonyms: ["email parent", "mail parent", "email du responsable"] },
  ],
};

const STAFF: ImportTarget = {
  key: "personnel", label: "Personnel", group: "Ressources humaines", cap: ["hr.manage"], unique: "staff_number",
  description: "Crée la personne et sa fiche dans le personnel (enseignants, administration, service).",
  fields: [
    ...PERSON,
    { name: "staff_number", label: "Matricule", type: "text", required: true, synonyms: ["matricule", "numero", "n agent", "id agent", "staff number"] },
    { name: "job_title", label: "Fonction", type: "text", required: true, synonyms: ["fonction", "poste", "emploi", "job", "titre"] },
    { name: "is_teacher", label: "Enseignant ?", type: "boolean", required: false, synonyms: ["enseignant", "professeur", "teacher"] },
    { name: "hired_on", label: "Date d'embauche", type: "date", required: false, synonyms: ["embauche", "date embauche", "entree", "date d'entree"] },
    { name: "department_id", label: "Département", type: "text", required: false, ref: "departments", synonyms: ["departement", "service"] },
  ],
};

function fieldOf(c: Column): ImportField {
  const type: ImportField["type"] = c.options ? "list"
    : ["integer", "bigint", "smallint", "numeric"].includes(c.type) ? "number"
    : c.type === "date" ? "date" : c.type === "timestamptz" ? "datetime" : c.type === "boolean" ? "boolean" : "text";
  return { name: c.name, label: columnLabel(c.name), type, required: c.required, options: c.options, ref: c.ref };
}

const MODULE_LABEL: Record<string, string> = {
  scolarite: "Scolarité", pedagogie: "Pédagogie", "emplois-du-temps": "Emplois du temps", notes: "Notes", finances: "Finances", rh: "Ressources humaines",
  paie: "Paie", "vie-scolaire": "Vie scolaire", sante: "Infirmerie", bibliotheque: "Bibliothèque", transport: "Transport", internat: "Internat",
  cantine: "Cantine", patrimoine: "Stocks et achats", communication: "Communication", documents: "Documents", evenements: "Événements",
  anciens: "Anciens et stages", securite: "Sécurité", admissions: "Admissions",
};

/** Capacités qui ouvrent chaque module (copie de la carte, sans dépendance au client). */
const MODULE_CAPS: Record<string, string[]> = {
  admissions: ["admissions.manage"], scolarite: ["students.manage", "academic.structure"], pedagogie: ["pedagogy.manage"], "emplois-du-temps": ["timetable.manage"],
  notes: ["grades.validate"], finances: ["finance.configure", "finance.accounting"], rh: ["hr.manage"], paie: ["payroll.manage"], "vie-scolaire": ["discipline.manage"],
  sante: ["health.access"], bibliotheque: ["library.manage"], transport: ["transport.manage"], internat: ["boarding.manage"], cantine: ["canteen.manage"],
  patrimoine: ["inventory.manage"], communication: ["communications.send"], documents: ["documents.issue"], evenements: ["events.manage"],
  anciens: ["alumni.manage"], securite: ["access.manage"],
};

const GENERIC: ImportTarget[] = RESOURCES
  .filter((r) => r.create === undefined && !r.where && r.module !== "parametres")
  .map((r) => {
    const fields = formColumns(r).filter((c) => c.type !== "uuid" || c.ref).map(fieldOf);
    const names = columnsOf(r.table).map((c) => c.name);
    return {
      key: `${r.module}/${r.slug}`, label: r.title, group: MODULE_LABEL[r.module] ?? r.module, cap: MODULE_CAPS[r.module] ?? ["settings.manage"],
      description: `Ajoute des lignes à « ${r.title} ».`, fields, unique: ["code", "barcode", "plate", "tag", "staff_number"].find((n) => names.includes(n)),
    };
  })
  .filter((t) => t.fields.length > 0);

export const IMPORT_TARGETS: ImportTarget[] = [STUDENTS, STAFF, ...GENERIC];
export const importTarget = (key: string) => IMPORT_TARGETS.find((t) => t.key === key);
export const MAX_ROWS = 5000;

/* ─── Lecture des fichiers ───────────────────────────────────────────────── */

export const plain = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[_\-.'’*]/g, " ").replace(/\s+/g, " ").trim();

/** CSV robuste : guillemets, retours à la ligne dans une cellule, séparateur ; , tabulation ou |. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const counts = [";", ",", "\t", "|"].map((s) => [s, firstLine.split(s).length - 1] as const);
  const sep = counts.sort((a, b) => b[1] - a[1])[0][1] > 0 ? counts[0][0] : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return toTable(rows);
}

function toTable(raw: unknown[][]): Table {
  const rows = raw.map((r) => r.map((c) => cellText(c))).filter((r) => r.some((c) => c !== ""));
  const [head = [], ...body] = rows;
  const width = Math.max(head.length, ...body.map((r) => r.length));
  const headers = Array.from({ length: width }, (_, i) => head[i]?.trim() || `Colonne ${i + 1}`);
  return { headers, rows: body.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? "")) };
}

function cellText(c: unknown): string {
  if (c == null) return "";
  if (c instanceof Date) return Number.isNaN(c.getTime()) ? "" : c.toISOString().slice(0, 10);
  if (typeof c === "boolean") return c ? "oui" : "non";
  return String(c).trim();
}

/** Lignes déjà découpées (tableur Excel). */
export const fromGrid = (grid: unknown[][]): Table => toTable(grid);

/** JSON : un tableau d'objets, ou un objet dont une clé contient ce tableau. */
export function parseJson(text: string): Table {
  let data: unknown = JSON.parse(text);
  if (!Array.isArray(data) && data && typeof data === "object") data = Object.values(data).find(Array.isArray) ?? [data];
  const items = (data as unknown[]).filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x));
  const headers = Array.from(new Set(items.flatMap((x) => Object.keys(x))));
  return { headers, rows: items.map((x) => headers.map((h) => cellText(x[h] !== null && typeof x[h] === "object" && !(x[h] instanceof Date) ? JSON.stringify(x[h]) : x[h]))) };
}

/**
 * Export de base de données (.sql de MySQL, PostgreSQL, SQLite, phpMyAdmin) :
 * on lit les instructions INSERT INTO ... VALUES, table par table.
 * Rien n'est exécuté : les valeurs sont extraites comme du texte.
 */
export function parseSqlDump(text: string): Record<string, Table> {
  const tables: Record<string, Table> = {};
  const re = /insert\s+(?:ignore\s+)?into\s+([`"[\]\w.]+)\s*(\(([^)]*)\))?\s*values\s*/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const name = m[1].replace(/[`"[\]]/g, "").split(".").pop()!;
    const cols = m[3] ? m[3].split(",").map((c) => c.trim().replace(/[`"[\]]/g, "")) : null;
    const { tuples, end } = readTuples(text, re.lastIndex);
    re.lastIndex = end;
    if (!tuples.length) continue;
    const t = (tables[name] ??= { headers: cols ?? tuples[0].map((_, i) => `Colonne ${i + 1}`), rows: [] });
    for (const tuple of tuples) t.rows.push(t.headers.map((_, i) => tuple[i] ?? ""));
  }
  return tables;
}

function readTuples(s: string, start: number) {
  const tuples: string[][] = [];
  let i = start;
  while (i < s.length) {
    while (/\s|,/.test(s[i] ?? "")) i++;
    if (s[i] !== "(") break;
    i++;
    const tuple: string[] = [];
    let cell = "";
    let quote: string | null = null;
    let wasQuoted = false;
    for (; i < s.length; i++) {
      const ch = s[i];
      if (quote) {
        if (ch === "\\" && quote === "'") { const n = s[++i]; cell += n === "n" ? "\n" : n === "t" ? "\t" : n; }
        else if (ch === quote && s[i + 1] === quote) { cell += ch; i++; }
        else if (ch === quote) quote = null;
        else cell += ch;
      } else if (ch === "'" || ch === '"') { quote = ch; wasQuoted = true; }
      else if (ch === "," || ch === ")") {
        const v = cell.trim();
        tuple.push(!wasQuoted && /^null$/i.test(v) ? "" : wasQuoted ? cell : v);
        cell = ""; wasQuoted = false;
        if (ch === ")") { i++; break; }
      } else if (!wasQuoted) cell += ch;
    }
    tuples.push(tuple);
    if (s[i] === ";") { i++; break; }
  }
  return { tuples, end: i };
}

/* ─── Correspondance des colonnes ────────────────────────────────────────── */

/** Associe chaque champ cible à la colonne du fichier qui lui ressemble le plus. */
export function autoMap(target: ImportTarget, headers: string[]): Mapping {
  const used = new Set<string>();
  const map: Mapping = {};
  const norm = headers.map((h) => [h, plain(h)] as const);
  for (const f of target.fields) {
    const names = [f.name, f.label, columnLabel(f.name), ...(f.synonyms ?? [])].map(plain);
    if (f.name.endsWith("_id")) names.push(plain(f.name.slice(0, -3)));
    const hit = norm.find(([h, n]) => !used.has(h) && names.includes(n))
      ?? norm.find(([h, n]) => !used.has(h) && n.length > 2 && names.some((x) => x.length > 3 && (n.startsWith(x) || x.startsWith(n))));
    map[f.name] = hit ? hit[0] : null;
    if (hit) used.add(hit[0]);
  }
  return map;
}

/* ─── Validation ─────────────────────────────────────────────────────────── */

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const TRUE = new Set(["oui", "o", "yes", "y", "vrai", "true", "1", "x"]);
const FALSE = new Set(["non", "n", "no", "faux", "false", "0", ""]);
const SEX: Record<string, string> = { m: "M", masculin: "M", homme: "M", garcon: "M", male: "M", h: "M", f: "F", feminin: "F", femme: "F", fille: "F", female: "F" };
const RELATION: Record<string, string> = { pere: "father", father: "father", papa: "father", mere: "mother", mother: "mother", maman: "mother", tuteur: "guardian", tutrice: "guardian", guardian: "guardian", parent: "guardian", autre: "other", other: "other" };

/** Date française (jj/mm/aaaa), ISO ou numéro de série Excel → AAAA-MM-JJ. */
export function toIsoDate(v: string): string | null {
  const s = v.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) { const y = m[3].length === 2 ? (+m[3] > 40 ? 1900 : 2000) + +m[3] : +m[3]; return valid(y, +m[2], +m[1]); }
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 86400000); return d.toISOString().slice(0, 10); }
  return null;
}
function valid(y: number, mo: number, d: number) {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null;
}

export function toNumber(v: string): number | null {
  const s = v.replace(/[\s  ]|fcfa|f cfa|xof|f$/gi, "");
  if (!s) return null;
  const n = Number(/,\d{1,3}$/.test(s) && !s.includes(".") ? s.replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function listValue(f: ImportField, raw: string): string | null {
  const p = plain(raw);
  if (f.name === "sex") return SEX[p] ?? null;
  if (f.name === "guardian_relationship" || f.name === "relationship") { const r = RELATION[p]; if (r && (!f.options || f.options.includes(r))) return r; }
  const opts = f.options ?? [];
  return opts.find((o) => plain(o) === p) ?? opts.find((o) => VALUE_LABELS[o] && plain(VALUE_LABELS[o]) === p) ?? null;
}

/**
 * Contrôle chaque ligne : champs obligatoires, formats, listes fermées, doublons.
 * `refs` donne, par table liée, les noms connus (en minuscules) → identifiant.
 */
export function checkRows(target: ImportTarget, table: Table, mapping: Mapping, refs: Record<string, Record<string, string>> = {}): CheckedRow[] {
  const index = Object.fromEntries(Object.entries(mapping).map(([f, h]) => [f, h ? table.headers.indexOf(h) : -1]));
  const seen = new Map<string, number>();
  return table.rows.slice(0, MAX_ROWS).map((row, i) => {
    const line = i + 2;
    const values: Record<string, unknown> = {};
    const issues: RowIssue[] = [];
    for (const f of target.fields) {
      const raw = index[f.name] >= 0 ? (row[index[f.name]] ?? "").trim() : "";
      if (!raw) {
        if (f.required) issues.push({ field: f.name, message: `${f.label} : obligatoire` });
        continue;
      }
      if (f.ref) {
        const known = refs[f.ref];
        const id = known?.[plain(raw)];
        if (known && !id) issues.push({ field: f.name, message: `${f.label} : « ${raw} » introuvable` });
        values[f.name] = id ?? raw;
        continue;
      }
      switch (f.type) {
        case "number": { const n = toNumber(raw); if (n == null) issues.push({ field: f.name, message: `${f.label} : « ${raw} » n'est pas un nombre` }); else values[f.name] = n; break; }
        case "date": { const d = toIsoDate(raw); if (!d) issues.push({ field: f.name, message: `${f.label} : date « ${raw} » illisible (jj/mm/aaaa)` }); else values[f.name] = d; break; }
        case "datetime": { const d = toIsoDate(raw.slice(0, 10)); const t = raw.match(/(\d{1,2}):(\d{2})/); if (!d) issues.push({ field: f.name, message: `${f.label} : date « ${raw} » illisible` }); else values[f.name] = `${d}T${t ? t[1].padStart(2, "0") + ":" + t[2] : "08:00"}:00+00:00`; break; }
        case "boolean": { const p = plain(raw); if (TRUE.has(p)) values[f.name] = true; else if (FALSE.has(p)) values[f.name] = false; else issues.push({ field: f.name, message: `${f.label} : « ${raw} » (oui ou non attendu)` }); break; }
        case "email": if (!EMAIL.test(raw)) issues.push({ field: f.name, message: `${f.label} : adresse « ${raw} » invalide` }); else values[f.name] = raw.toLowerCase(); break;
        case "list": { const v = listValue(f, raw); if (!v) issues.push({ field: f.name, message: `${f.label} : « ${raw} » n'est pas une valeur permise` }); else values[f.name] = v; break; }
        default: values[f.name] = raw;
      }
    }
    if (target.unique && values[target.unique] != null) {
      const k = plain(String(values[target.unique]));
      const first = seen.get(k);
      if (first) issues.push({ field: target.unique, message: `Doublon de la ligne ${first}` });
      else seen.set(k, line);
    }
    return { line, values, issues };
  });
}

/** Tables liées à résoudre pour une cible (nom de table → colonne affichée). */
export const refTables = (target: ImportTarget) =>
  Array.from(new Set(target.fields.filter((f) => f.ref).map((f) => f.ref!))).map((t) => ({ table: t, display: displayOf(t) }));

/** Modèle CSV vide à remplir, avec les bons en-têtes. */
export const templateCsv = (target: ImportTarget) => `﻿${target.fields.map((f) => `${f.label}${f.required ? " *" : ""}`).join(";")}\n`;
