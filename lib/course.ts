import "server-only";
import { cache } from "react";
import { moduleLessons } from "@/lib/course-outline";
import { rows, unwrap } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type {
  Activity, Assessment, Attempt, Formation, FormationOutline, LessonProgress, LessonSummary, ModuleOutline,
} from "@/lib/types";

const FORMATION_COLUMNS = "id, slug, title, subtitle, description, level, estimated_hours, cover_image, is_published, position";

const OUTLINE = `${FORMATION_COLUMNS},
  modules (id, slug, title, description, objectives, illustration, cover_image, position, is_published,
    chapters (id, slug, title, description, position, is_published,
      lessons (id, slug, title, duration_minutes, position, is_published)))`;

const byPosition = <T extends { position: number }>(items: T[]) => [...items].sort((a, b) => a.position - b.position);

/** Formations visibles par l'utilisateur, la formation principale en premier. */
export const getFormations = cache(async (includeDrafts = false): Promise<Formation[]> => {
  const supabase = await createClient();
  const query = supabase.from("formations").select(FORMATION_COLUMNS).order("position").order("created_at");
  return rows<Formation>(await (includeDrafts ? query : query.eq("is_published", true)));
});

/**
 * Plan d'une formation, trié (par défaut la formation principale). Sans
 * `includeDrafts`, seuls les éléments publiés sont conservés, y compris pour
 * les gestionnaires de contenu que RLS laisse tout voir.
 */
export const getOutline = cache(async (includeDrafts = false, slug?: string): Promise<FormationOutline | null> => {
  const supabase = await createClient();
  let query = supabase.from("formations").select(OUTLINE).order("position").order("created_at").limit(1);
  if (slug) query = query.eq("slug", slug);
  if (!includeDrafts) query = query.eq("is_published", true);
  const data = unwrap(await query.maybeSingle());
  if (!data) return null;
  const formation = data as unknown as FormationOutline;
  const keep = <T extends { is_published: boolean }>(items: T[]) =>
    includeDrafts ? items : items.filter((i) => i.is_published);
  return {
    ...formation,
    modules: byPosition(keep(formation.modules)).map((m) => ({
      ...m,
      chapters: byPosition(keep(m.chapters)).map((c) => ({ ...c, lessons: byPosition(keep(c.lessons)) })),
    })),
  };
});

export { moduleLessons };

export const flattenLessons = (formation: FormationOutline): LessonSummary[] =>
  formation.modules.flatMap(moduleLessons);

/** Lue une seule fois par requête : la barre latérale et la page s'en servent toutes deux. */
export const getProgressMap = cache(async (userId: string) => {
  const supabase = await createClient();
  const data = rows<LessonProgress>(
    await supabase
      .from("lesson_progress")
      .select("lesson_id, status, scroll_ratio, time_spent_seconds, last_viewed_at, completed_at")
      .eq("user_id", userId),
  );
  return new Map(data.map((p) => [p.lesson_id, p]));
});

export type ModuleState = "done" | "started" | "todo";

export function moduleProgress(m: ModuleOutline, progress: Map<string, LessonProgress>) {
  const lessons = moduleLessons(m);
  const done = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
  const started = lessons.some((l) => progress.has(l.id));
  const state: ModuleState = lessons.length > 0 && done === lessons.length ? "done" : started ? "started" : "todo";
  return {
    done,
    total: lessons.length,
    percent: lessons.length ? Math.round((100 * done) / lessons.length) : 0,
    state,
    minutes: lessons.reduce((sum, l) => sum + l.duration_minutes, 0),
  };
}

/** Leçon à reprendre : la dernière consultée non terminée, sinon la première non terminée. */
export function resumeLesson(formation: FormationOutline, progress: Map<string, LessonProgress>) {
  const lessons = flattenLessons(formation);
  const started = lessons
    .filter((l) => progress.get(l.id)?.status === "in_progress")
    .sort((a, b) => progress.get(b.id)!.last_viewed_at.localeCompare(progress.get(a.id)!.last_viewed_at));
  return started[0] ?? lessons.find((l) => progress.get(l.id)?.status !== "completed") ?? null;
}

/** Dernière leçon consultée, terminée ou non. */
export function lastLesson(formation: FormationOutline, progress: Map<string, LessonProgress>) {
  return (
    flattenLessons(formation)
      .filter((l) => progress.has(l.id))
      .sort((a, b) => progress.get(b.id)!.last_viewed_at.localeCompare(progress.get(a.id)!.last_viewed_at))[0] ?? null
  );
}

/** Première leçon qui suit la dernière terminée, dans l'ordre du programme. */
export function nextLesson(formation: FormationOutline, progress: Map<string, LessonProgress>) {
  const lessons = flattenLessons(formation);
  const lastDone = lessons.findLastIndex((l) => progress.get(l.id)?.status === "completed");
  return lessons.slice(lastDone + 1).find((l) => progress.get(l.id)?.status !== "completed") ?? null;
}

export function moduleOfLesson(formation: FormationOutline, lessonId: string) {
  return formation.modules.find((m) => m.chapters.some((c) => c.lessons.some((l) => l.id === lessonId))) ?? null;
}

/** Tentatives comptées dans les résultats : tout sauf les questions de compréhension. */
export type AttemptWithAssessment = Attempt & { assessments: Pick<Assessment, "title" | "kind" | "formation_id"> };

export const getScoredAttempts = cache(async (userId: string) => {
  const supabase = await createClient();
  return rows<AttemptWithAssessment>(
    await supabase
      .from("attempts")
      .select("*, assessments!inner (title, kind, formation_id)")
      .eq("user_id", userId)
      .eq("status", "submitted")
      .neq("assessments.kind", "lesson_check")
      .order("submitted_at", { ascending: false }),
  );
});

export async function getActivities(userId: string, limit = 8) {
  const supabase = await createClient();
  return rows<Activity>(
    await supabase
      .from("activities")
      .select("id, type, label, details, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
  );
}

/** Une évaluation est-elle disponible maintenant ? */
export function availability(a: Pick<Assessment, "opens_at" | "closes_at">, now = Date.now()) {
  if (a.opens_at && now < new Date(a.opens_at).getTime()) return "not_open" as const;
  if (a.closes_at && now > new Date(a.closes_at).getTime()) return "closed" as const;
  return "open" as const;
}
