import "server-only";
import { isUuid, rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { AssessmentKind } from "@/lib/types";

export type ResultFilters = {
  student?: string;
  module?: string;
  evaluation?: string;
  from?: string;
  to?: string;
  status?: "reussi" | "echec";
};

export type ResultRow = {
  id: string;
  user_id: string;
  score: number | null;
  passed: boolean | null;
  submitted_at: string | null;
  profiles: { full_name: string; email: string } | null;
  assessments: { title: string; kind: AssessmentKind; modules: { title: string } | null } | null;
};

const isDate = (value: string | null | undefined): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Ne conserve que les filtres valides : ils viennent de l'adresse de la page. */
export function parseResultFilters(get: (name: string) => string | null | undefined): ResultFilters {
  const student = get("etudiant");
  const moduleId = get("module");
  const evaluation = get("evaluation");
  const from = get("du");
  const to = get("au");
  const status = get("statut");
  return {
    ...(student && isUuid(student) ? { student } : {}),
    ...(moduleId && isUuid(moduleId) ? { module: moduleId } : {}),
    ...(evaluation && isUuid(evaluation) ? { evaluation } : {}),
    ...(isDate(from) ? { from } : {}),
    ...(isDate(to) ? { to } : {}),
    ...(status === "reussi" || status === "echec" ? { status } : {}),
  };
}

export function filtersToQuery(filters: ResultFilters) {
  const params = new URLSearchParams();
  if (filters.student) params.set("etudiant", filters.student);
  if (filters.module) params.set("module", filters.module);
  if (filters.evaluation) params.set("evaluation", filters.evaluation);
  if (filters.from) params.set("du", filters.from);
  if (filters.to) params.set("au", filters.to);
  if (filters.status) params.set("statut", filters.status);
  return params;
}

/**
 * Résultats filtrés. RLS limite déjà la lecture aux étudiants que l'appelant peut
 * suivre : un enseignant ne voit jamais les notes d'un étudiant qui n'est pas le sien.
 */
export async function queryResults(filters: ResultFilters, range?: { from: number; to: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("attempts")
    .select("id, user_id, score, passed, submitted_at, profiles (full_name, email), assessments!inner (title, kind, module_id, modules!assessments_module_id_fkey (title))", { count: "exact" })
    .eq("status", "submitted")
    .neq("assessments.kind", "lesson_check")
    .order("submitted_at", { ascending: false });

  if (filters.student) query = query.eq("user_id", filters.student);
  if (filters.module) query = query.eq("assessments.module_id", filters.module);
  if (filters.evaluation) query = query.eq("assessment_id", filters.evaluation);
  if (filters.from) query = query.gte("submitted_at", `${filters.from}T00:00:00`);
  if (filters.to) query = query.lte("submitted_at", `${filters.to}T23:59:59`);
  if (filters.status) query = query.eq("passed", filters.status === "reussi");

  const result = await (range ? query.range(range.from, range.to) : query.limit(10000));
  return { results: rows<ResultRow>(result), count: result.count ?? 0 };
}
