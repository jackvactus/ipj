/**
 * Documents financiers : en-tête de l'école (logo, coordonnées, mentions légales)
 * et montants écrits en toutes lettres, comme l'exigent les factures et reçus.
 */

export type DocumentStyle = "classique" | "moderne" | "sobre";

export type Letterhead = {
  id: string;
  name: string;
  code: string;
  motto: string | null;
  address: string | null;
  city: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  headName: string | null;
  headTitle: string;
  currency: string;
  brandColor: string;
  logoUrl: string | null;
  legalId: string | null;
  registrationId: string | null;
  bankDetails: string | null;
  mobileMoney: string | null;
  paymentTerms: string | null;
  footer: string | null;
  quoteValidityDays: number;
  style: DocumentStyle;
};

export const LETTERHEAD_COLUMNS =
  "id, name, code, motto, address, city, country, phone, email, website, head_name, head_title, currency, brand_color, logo_path, legal_id, registration_id, bank_details, mobile_money, payment_terms, document_footer, quote_validity_days, document_style";
/** Colonnes présentes avant la migration 025, pour rester lisible sur une base pas encore à jour. */
const BASE_COLUMNS = "id, name, code, motto, address, city, country, phone, email, website, head_name, head_title, currency, brand_color";

const PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,200}$/;

/** URL publique du logo d'une école (dossier « establishment-branding/<école>/… »). */
export function schoolLogoUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base || !path || !PATH.test(path)) return null;
  return `${base}/storage/v1/object/public/establishment-branding/${path.split("/").map(encodeURIComponent).join("/")}`;
}

type Row = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function toLetterhead(row: Row): Letterhead {
  const style = row.document_style === "moderne" || row.document_style === "sobre" ? row.document_style : "classique";
  return {
    id: String(row.id), name: String(row.name ?? "Établissement"), code: String(row.code ?? ""),
    motto: text(row.motto), address: text(row.address), city: text(row.city), country: text(row.country) ?? "Togo",
    phone: text(row.phone), email: text(row.email), website: text(row.website),
    headName: text(row.head_name), headTitle: text(row.head_title) ?? "Le Directeur",
    currency: text(row.currency) ?? "XOF", brandColor: /^#[0-9A-Fa-f]{6}$/.test(String(row.brand_color)) ? String(row.brand_color) : "#0E5A47",
    logoUrl: schoolLogoUrl(text(row.logo_path)), legalId: text(row.legal_id), registrationId: text(row.registration_id),
    bankDetails: text(row.bank_details), mobileMoney: text(row.mobile_money), paymentTerms: text(row.payment_terms), footer: text(row.document_footer),
    quoteValidityDays: Number(row.quote_validity_days ?? 30) || 30, style,
  };
}

type Client = { from: (table: string) => { select: (cols: string) => { eq: (c: string, v: string) => { single: () => PromiseLike<{ data: unknown; error: { message?: string } | null }> } } } };

/** En-tête de l'établissement ; retombe sur les colonnes de base si la migration 025 manque. */
export async function loadLetterhead(supabase: unknown, estId: string): Promise<Letterhead & { ready: boolean }> {
  const db = supabase as Client;
  const full = await db.from("establishments").select(LETTERHEAD_COLUMNS).eq("id", estId).single();
  if (!full.error && full.data) return { ...toLetterhead(full.data as Row), ready: true };
  const base = await db.from("establishments").select(BASE_COLUMNS).eq("id", estId).single();
  return { ...toLetterhead((base.data ?? { id: estId }) as Row), ready: false };
}

// ─── Montant en toutes lettres (règles françaises de 1990 : traits d'union partout) ──
const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const TENS = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];

function below100(n: number, final = true): string {
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) {
    const t = Math.floor(n / 10), u = n % 10;
    if (u === 0) return TENS[t];
    return u === 1 ? `${TENS[t]}-et-un` : `${TENS[t]}-${UNITS[u]}`;
  }
  if (n < 80) return n === 71 ? "soixante-et-onze" : `soixante-${below100(n - 60)}`;
  if (n === 80) return final ? "quatre-vingts" : "quatre-vingt";
  return `quatre-vingt-${below100(n - 80)}`;
}

function below1000(n: number, final: boolean): string {
  const h = Math.floor(n / 100), r = n % 100;
  if (h === 0) return below100(r, final);
  const head = h === 1 ? "cent" : `${UNITS[h]}-cent${r === 0 && final ? "s" : ""}`;
  return r === 0 ? head : `${head}-${below100(r, final)}`;
}

/** 1 250 500 → « un-million-deux-cent-cinquante-mille-cinq-cents ». */
export function numberInWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "zéro";
  const scales: [number, string, string][] = [[1e9, "milliard", "milliards"], [1e6, "million", "millions"]];
  const parts: string[] = [];
  for (const [size, one, many] of scales) {
    const q = Math.floor(n / size);
    if (q > 0) { parts.push(`${below1000(q, true)}-${q > 1 ? many : one}`); n %= size; }
  }
  const thousands = Math.floor(n / 1000);
  if (thousands > 0) { parts.push(thousands === 1 ? "mille" : `${below1000(thousands, false)}-mille`); n %= 1000; }
  if (n > 0) parts.push(below1000(n, true));
  return (value < 0 ? "moins-" : "") + parts.join("-");
}

const CURRENCY_WORDS: Record<string, [string, string]> = {
  XOF: ["franc CFA", "francs CFA"], XAF: ["franc CFA", "francs CFA"], EUR: ["euro", "euros"], USD: ["dollar", "dollars"], GHS: ["cedi", "cedis"], NGN: ["naira", "nairas"],
};

/** « Cent-cinquante-mille francs CFA » : le montant tel qu'il s'écrit au bas d'une facture. */
export function amountInWords(value: number, currency = "XOF") {
  const words = numberInWords(value);
  const [one, many] = CURRENCY_WORDS[currency] ?? [currency, currency];
  const unit = Math.abs(Math.floor(value)) <= 1 ? one : /(million|milliard)s?$/.test(words) ? `de ${many}` : many;
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} ${unit}`;
}

export const METHOD_LABELS: Record<string, string> = { cash: "Espèces", bank: "Virement bancaire", cheque: "Chèque", mobile_money: "Mobile Money", card: "Carte bancaire" };
export const PROVIDER_LABELS: Record<string, string> = { yas: "Yas (T-Money)", moov: "Moov Money (Flooz)", orange: "Orange Money", wave: "Wave", mtn: "MTN MoMo", autre: "Autre opérateur" };
export const JOURNAL_LABELS: Record<string, string> = { VTE: "Ventes", CAI: "Caisse", BNQ: "Banque", ACH: "Achats", PAI: "Paie", OD: "Opérations diverses" };
