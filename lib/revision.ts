/** Mémoire d'une carte : plus sa boîte est haute, moins elle revient souvent. */
export type CardMemory = { box: number; seen: string };
export type CardMemories = Record<string, CardMemory>;

export const MAX_BOX = 3;

/** Une réussite fait monter d'une boîte, un oubli renvoie au début. */
export function remember(memory: CardMemory | undefined, known: boolean, seen: string): CardMemory {
  return { box: known ? Math.min(MAX_BOX, (memory?.box ?? 0) + 1) : 0, seen };
}

/** Les cartes les moins sues d'abord ; le hasard départage celles de même niveau. */
export function deckOrder<T extends { term: string }>(cards: T[], memories: CardMemories, random: () => number = Math.random) {
  return cards
    .map((card) => ({ card, weight: memories[card.term]?.box ?? 0, tie: random() }))
    .sort((a, b) => a.weight - b.weight || a.tie - b.tie)
    .map((entry) => entry.card);
}

export const masteredCount = (memories: CardMemories, terms: string[]) =>
  terms.filter((term) => (memories[term]?.box ?? 0) >= MAX_BOX).length;

export type Bookmark = { slug: string; title: string; module: string | null; savedAt: string };

export function toggleBookmark(list: Bookmark[], lesson: Omit<Bookmark, "savedAt">, savedAt: string) {
  return list.some((b) => b.slug === lesson.slug) ? list.filter((b) => b.slug !== lesson.slug) : [{ ...lesson, savedAt }, ...list];
}

export const bookmarksKey = (userId: string) => `ic3-bookmarks-${userId}`;
export const cardsKey = (userId: string) => `ic3-cards-${userId}`;
export const notesKey = (userId: string) => `ic3-notes-${userId}`;

export function readJson<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return value === null ? fallback : (value as T);
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Le texte à lire à voix haute : un bloc n'est retenu que s'il ne contient pas d'autre bloc. */
export function speakableText(blocks: { text: string; hasChildBlock: boolean; decorative: boolean }[]) {
  return blocks.filter((b) => !b.hasChildBlock && !b.decorative && b.text.trim().length > 0);
}
