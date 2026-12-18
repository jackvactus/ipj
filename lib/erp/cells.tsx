import Link from "next/link";
import { Status } from "@/components/erp/ui";
import { day, dayTime, dec, int, xof } from "@/lib/erp/format";
import { WEEKDAYS, valueLabel } from "@/lib/erp/labels";
import { RESOURCES, displayOf, type Column } from "@/lib/erp/resources";

const MONEY = /(^|_)(amount|total|balance|paid|price|cost|salary|budget|credited|tuition|penalty|deposit|fee|gross|net|advance|monthly|unit_price|expected|counted|opening|closing)($|_)/;
const STATUS = new Set(["status", "outcome", "severity", "priority", "stage", "decision", "mark", "direction", "kind_status"]);

export const isMoney = (c: Column) => ["integer", "bigint", "numeric"].includes(c.type) && MONEY.test(c.name);

/** Adresse de la fiche d'une ligne, d'après le premier écran qui montre sa table. */
export function recordHref(table: string, id: string) {
  if (table === "student_records") return `/erp/eleves/${id}`;
  const r = RESOURCES.find((x) => x.table === table && !x.where);
  if (!r) return null;
  return r.slug ? `/erp/${r.module}/${r.slug}/${id}` : `/erp/${r.module}/${id}`;
}

/** Alias PostgREST d'une colonne liée : la ligne embarquée arrive sous ce nom. */
export const refAlias = (name: string) => `${name}__ref`;

/** Sélection PostgREST : colonnes demandées et, pour chaque lien, le libellé de la ligne liée. */
export function selectFor(columns: Column[], names: string[] | "*") {
  const picked = names === "*" ? columns : names.map((n) => columns.find((c) => c.name === n)).filter((c): c is Column => !!c);
  const embeds = picked.filter((c) => c.ref && c.ref !== "establishments").map((c) => `${refAlias(c.name)}:${c.name}(id,${displayOf(c.ref!)})`);
  const base = names === "*" ? ["*"] : Array.from(new Set(["id", ...picked.map((c) => c.name), ...(columns.some((c) => c.name === "archived_at") ? ["archived_at"] : [])]));
  return [...base, ...embeds].join(",");
}

export function refLabel(row: Record<string, unknown>, c: Column) {
  const ref = row[refAlias(c.name)] as Record<string, unknown> | null | undefined;
  if (!ref) return null;
  const label = ref[displayOf(c.ref!)];
  if (c.ref === "timetable_entries") return WEEKDAYS[Number(label)] ?? String(label);
  if (typeof label === "string" && /^\d{4}-\d{2}-\d{2}$/.test(label)) return day(label);
  return label == null ? null : String(label);
}

/** Valeur lisible d'une cellule : liens, statuts, montants, dates. */
export function Cell({ column, row, link = true }: { column?: Column; row: Record<string, unknown>; link?: boolean }) {
  if (!column) return <span className="text-muted-foreground">—</span>;
  const value = row[column.name];
  if (value == null || value === "") return <span className="text-muted-foreground">—</span>;
  if (column.ref) {
    const label = refLabel(row, column) ?? `${String(value).slice(0, 8)}…`;
    const href = link ? recordHref(column.ref, String(value)) : null;
    return href ? <Link href={href} className="font-medium text-primary underline-offset-4 hover:underline">{label}</Link> : <span>{label}</span>;
  }
  if (STATUS.has(column.name) || (column.options && column.options.length > 0 && column.type === "text")) return <Status value={String(value)} />;
  if (column.type === "boolean") return value ? <span className="font-semibold text-success">Oui</span> : <span className="text-muted-foreground">Non</span>;
  if (column.type === "date") return <span className="tabular-nums">{day(String(value))}</span>;
  if (column.type === "timestamptz") return <span className="tabular-nums">{dayTime(String(value))}</span>;
  if (column.name === "weekday") return <span>{WEEKDAYS[Number(value)] ?? String(value)}</span>;
  if (isMoney(column)) return <span className="font-semibold tabular-nums">{xof(value as number)}</span>;
  if (column.type === "numeric") return <span className="tabular-nums">{dec(value as number)}</span>;
  if (["integer", "bigint", "smallint"].includes(column.type)) return <span className="tabular-nums">{int(value as number)}</span>;
  if (column.type === "text[]") return <span>{(value as string[]).map(valueLabel).join(", ")}</span>;
  if (column.type === "jsonb") return <span className="font-mono text-xs text-muted-foreground">{JSON.stringify(value).slice(0, 60)}</span>;
  if (column.type === "time") return <span className="tabular-nums">{String(value).slice(0, 5)}</span>;
  const text = String(value);
  return <span title={text.length > 80 ? text : undefined}>{text.length > 80 ? `${text.slice(0, 80)}…` : text}</span>;
}

/** Texte brut pour l'export (CSV / Excel). */
export function plain(column: Column | undefined, row: Record<string, unknown>) {
  if (!column) return "";
  const value = row[column.name];
  if (value == null) return "";
  if (column.ref) return refLabel(row, column) ?? String(value);
  if (column.type === "boolean") return value ? "Oui" : "Non";
  if (column.type === "text[]") return (value as string[]).join(", ");
  if (column.type === "jsonb") return JSON.stringify(value);
  if (column.name === "weekday") return WEEKDAYS[Number(value)] ?? String(value);
  if (column.options?.length || STATUS.has(column.name)) return valueLabel(String(value));
  return String(value);
}
