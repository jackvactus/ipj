import "server-only";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { FORMATION_SLUG } from "@/lib/content/slug";

/** Étiquette du cache du programme public, invalidée à chaque modification des contenus. */
export const PUBLIC_PROGRAM_TAG = "public-program";

export type PublicModule = {
  slug: string;
  title: string;
  description: string | null;
  objectives: string[];
  illustration: string | null;
  cover_image: string | null;
  position: number;
  chapters: { title: string; lessons: { title: string; duration_minutes: number }[] }[];
};

export type PublicProgram = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  level: string | null;
  estimated_hours: number | null;
  cover_image: string | null;
  assessment_count: number;
  exercise_count: number;
  question_count: number;
  modules: PublicModule[];
};

/**
 * Le programme publié est le même pour tous les visiteurs : il est lu sans
 * session (rôle anon, autorisé sur cette fonction) et gardé en cache cinq minutes.
 */
export const getPublicProgram = unstable_cache(
  async (): Promise<PublicProgram | null> => {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.rpc("get_public_program", { p_slug: FORMATION_SLUG });
    // Une erreur n'est pas mise en cache : la page réessaiera à la prochaine visite.
    if (error) throw new Error(error.message);
    return (data as PublicProgram | null) ?? null;
  },
  ["public-program", FORMATION_SLUG],
  { revalidate: 300, tags: [PUBLIC_PROGRAM_TAG] },
);

export function programStats(program: PublicProgram) {
  const lessons = program.modules.flatMap((m) => m.chapters.flatMap((c) => c.lessons));
  return {
    modules: program.modules.length,
    lessons: lessons.length,
    minutes: lessons.reduce((sum, l) => sum + l.duration_minutes, 0),
    exercises: program.exercise_count,
    assessments: program.assessment_count,
    questions: program.question_count,
  };
}

export function moduleStats(m: PublicModule) {
  const lessons = m.chapters.flatMap((c) => c.lessons);
  return { lessons: lessons.length, minutes: lessons.reduce((sum, l) => sum + l.duration_minutes, 0) };
}
