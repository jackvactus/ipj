import "server-only";
import { flattenLessons, getOutline } from "@/lib/course";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Definition } from "@/lib/types";

export type GlossaryTerm = {
  term: string;
  definition: string;
  lesson: { slug: string; title: string };
  module: string;
};

type LessonDefinitions = { slug: string; title: string; definitions: Definition[] };

/** Tous les mots définis dans les leçons publiées. Un mot n'apparaît qu'à sa première définition. */
export async function getGlossary() {
  const outline = await getOutline();
  const lessons = outline ? flattenLessons(outline) : [];
  const order = lessons.map((l) => l.slug);
  const modules = new Map(
    (outline?.modules ?? []).flatMap((m, i) => m.chapters.flatMap((c) => c.lessons.map((l) => [l.slug, `Module ${i + 1} · ${m.title}`] as const))),
  );
  const data = rows<LessonDefinitions>(
    await (await createClient()).from("lessons").select("slug, title, definitions").eq("is_published", true),
  );

  const terms = new Map<string, GlossaryTerm>();
  for (const lesson of data.filter((l) => order.includes(l.slug)).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug))) {
    for (const { term, definition } of lesson.definitions ?? []) {
      const key = term.trim().toLowerCase();
      if (key && !terms.has(key)) {
        terms.set(key, { term: term.trim(), definition, lesson: { slug: lesson.slug, title: lesson.title }, module: modules.get(lesson.slug) ?? "" });
      }
    }
  }
  return { entries: [...terms.values()], moduleCount: outline?.modules.length ?? 0 };
}
