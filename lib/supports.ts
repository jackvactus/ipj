/**
 * Les deux supports de cours PDF. Chaque leçon indique ses pages d'origine sous la
 * forme « ASD1 25-28 » (polycopié d'algorithmique) ou « SQL 4-8 » (cours de bases
 * de données). Le nom du fichier déposé dans la bibliothèque permet de retrouver
 * le bon PDF : il doit contenir « asd1 » ou « sql ».
 */
export type SupportKey = "ASD1" | "SQL";

export const SUPPORTS: Record<SupportKey, { label: string; title: string; match: RegExp; offset: number }> = {
  ASD1: {
    label: "Polycopié d'algorithmique",
    title: "Algorithmique et Structures de Données I (Dr H. Bouziane, USTO-MB)",
    match: /asd1|algorithm/i,
    // Les pages du polycopié sont numérotées après 4 pages de garde.
    offset: 4,
  },
  SQL: {
    label: "Cours de bases de données",
    title: "Bases de données relationnelles et langage SQL",
    match: /sql|bases?-de-donnees/i,
    offset: 0,
  },
};

/** Le support, les pages lisibles et la première page du PDF à ouvrir. */
export function parseSourcePages(value: string | null | undefined) {
  const match = value?.trim().match(/^(ASD1|SQL)\s+(.+)$/);
  if (!match) return null;
  const key = match[1] as SupportKey;
  const first = Number(match[2].match(/\d+/)?.[0] ?? 1);
  return { key, pages: match[2], label: SUPPORTS[key].label, pdfPage: first + SUPPORTS[key].offset };
}

/** Parmi les supports officiels, celui qui correspond à la leçon. */
export function pickSupport<T extends { storage_path: string | null; title: string }>(supports: T[], key: SupportKey): T | null {
  return supports.find((s) => SUPPORTS[key].match.test(`${s.storage_path ?? ""} ${s.title}`)) ?? null;
}
