/** Mise en forme des montants (francs CFA, sans décimales), dates et nombres. */
const money = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Lome" });
const dateTime = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lome" });
const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lome" });

export const xof = (value: number | string | null | undefined) => (value == null || value === "" ? "—" : `${money.format(Number(value))} F`);
export const dec = (value: number | string | null | undefined) => (value == null || value === "" ? "—" : decimal.format(Number(value)));
export const int = (value: number | string | null | undefined) => (value == null || value === "" ? "—" : integer.format(Number(value)));
export const pct = (value: number | string | null | undefined) => (value == null || value === "" ? "—" : `${decimal.format(Number(value)).replace(/,00$/, "")} %`);
export const day = (value: string | null | undefined) => (value ? date.format(new Date(value.length === 10 ? `${value}T12:00:00Z` : value)) : "—");
export const dayTime = (value: string | null | undefined) => (value ? dateTime.format(new Date(value)) : "—");
export const longDay = (value: Date | string = new Date()) => long.format(typeof value === "string" ? new Date(value) : value);

export function formatValue(value: unknown, format?: string) {
  if (format === "xof") return xof(value as number);
  if (format === "pct") return pct(value as number);
  if (format === "dec") return dec(value as number);
  if (format === "int") return int(value as number);
  return value == null ? "—" : String(value);
}

/** Initiales pour un avatar : « AGBEKO Selom » donne « SA ». */
export function initials(name: string) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 1][0] + parts[0][0]).toUpperCase();
}
