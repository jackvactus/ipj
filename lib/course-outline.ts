import type { ModuleOutline } from "@/lib/types";

/** Leçons d'un module, utilisable aussi hors du serveur. */
export const moduleLessons = (m: ModuleOutline) => m.chapters.flatMap((c) => c.lessons);
