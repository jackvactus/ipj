"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { parseQuestionList, type ImportProblem } from "@/lib/csv-import";
import { createClient } from "@/lib/supabase/server";

type Result<T = unknown> = { error?: string; success?: string; data?: T };

const uuid = z.string().uuid();
const suffix = () => Math.random().toString(36).slice(2, 7);

function refreshContent() {
  revalidatePath("/admin/contenus", "layout");
  revalidatePath("/etudiant", "layout");
  revalidatePath("/apprendre", "layout");
  revalidatePath("/programme");
  revalidatePath("/", "page");
}

function refreshAssessments() {
  revalidatePath("/admin/evaluations", "layout");
  revalidatePath("/admin/questions");
  revalidatePath("/etudiant/evaluations");
}

/** Copie une leçon et ses exercices. La copie reste en brouillon. */
export async function duplicateLesson(id: string): Promise<Result<{ id: string }>> {
  await requirePermission("content.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("*").eq("id", id).maybeSingle();
  if (!lesson) return { error: "Leçon introuvable." };

  const { id: _id, created_at: _created, updated_at: _updated, ...values } = lesson as Record<string, unknown>;
  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("chapter_id", lesson.chapter_id);
  const { data: copy, error } = await supabase
    .from("lessons")
    .insert({
      ...values,
      title: `${lesson.title} (copie)`.slice(0, 200),
      slug: `${String(lesson.slug).slice(0, 60)}-copie-${suffix()}`,
      position: count ?? 0,
      is_published: false,
    })
    .select("id")
    .single();
  if (error || !copy) return { error: "La duplication a échoué." };

  const { data: exercises } = await supabase.from("exercises").select("*").eq("lesson_id", id).order("position");
  const list = exercises ?? [];
  if (list.length > 0) {
    const { data: solutions } = await supabase.from("exercise_solutions").select("exercise_id, correction").in("exercise_id", list.map((e) => e.id));
    const corrections = new Map((solutions ?? []).map((s) => [s.exercise_id as string, s.correction as string]));
    for (const exercise of list) {
      const { id: exerciseId, created_at: _c, updated_at: _u, ref: _ref, ...rest } = exercise as Record<string, unknown>;
      const { data: created, error: exerciseError } = await supabase
        .from("exercises")
        .insert({ ...rest, lesson_id: copy.id })
        .select("id")
        .single();
      if (exerciseError || !created) return { error: "La leçon est copiée, mais pas tous ses exercices." };
      const correction = corrections.get(exerciseId as string);
      if (correction) await supabase.from("exercise_solutions").insert({ exercise_id: created.id, correction });
    }
  }
  refreshContent();
  return { data: { id: copy.id as string } };
}

/** Publie ou retire d'un coup un module, ses chapitres et ses leçons. */
export async function setModulePublished(moduleId: string, value: boolean): Promise<Result> {
  await requirePermission("content.manage");
  if (!uuid.safeParse(moduleId).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data: chapters } = await supabase.from("chapters").select("id").eq("module_id", moduleId);
  const chapterIds = (chapters ?? []).map((c) => c.id as string);
  const steps = [
    await supabase.from("modules").update({ is_published: value }).eq("id", moduleId),
    await supabase.from("chapters").update({ is_published: value }).eq("module_id", moduleId),
    ...(chapterIds.length ? [await supabase.from("lessons").update({ is_published: value }).in("chapter_id", chapterIds)] : []),
  ];
  if (steps.some((step) => step.error)) return { error: "La modification a échoué." };
  refreshContent();
  return { success: value ? "Module entier publié." : "Module entier retiré." };
}

/** Rétablit une version. La version en cours part dans l'historique : rien n'est perdu. */
export async function restoreLessonVersion(versionId: string): Promise<Result> {
  await requirePermission("content.manage");
  if (!uuid.safeParse(versionId).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data: version } = await supabase
    .from("lesson_versions")
    .select("lesson_id, title, summary, body, recap")
    .eq("id", versionId)
    .maybeSingle();
  if (!version) return { error: "Version introuvable." };
  const { lesson_id: lessonId, ...values } = version;
  const { error } = await supabase.from("lessons").update(values).eq("id", lessonId);
  if (error) return { error: "La restauration a échoué." };
  revalidatePath(`/admin/contenus/lecon/${lessonId}`, "layout");
  refreshContent();
  return { success: "Version rétablie." };
}

/** Copie une évaluation avec ses questions. La copie reste en brouillon. */
export async function duplicateAssessment(id: string): Promise<Result<{ id: string }>> {
  await requirePermission("assessments.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data: assessment } = await supabase.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!assessment) return { error: "Évaluation introuvable." };

  const { id: _id, ref: _ref, created_at: _created, updated_at: _updated, ...values } = assessment as Record<string, unknown>;
  const { data: copy, error } = await supabase
    .from("assessments")
    .insert({ ...values, title: `${assessment.title} (copie)`.slice(0, 200), is_published: false })
    .select("id")
    .single();
  if (error || !copy) return { error: "La duplication a échoué." };

  const { data: links } = await supabase.from("assessment_modules").select("module_id").eq("assessment_id", id);
  if (links?.length) {
    await supabase.from("assessment_modules").insert(links.map((l) => ({ assessment_id: copy.id, module_id: l.module_id })));
  }

  const { data: questions } = await supabase.from("questions").select("*, question_options (*)").eq("assessment_id", id).order("position");
  for (const question of questions ?? []) {
    const { id: _q, ref: _qr, created_at: _qc, updated_at: _qu, question_options: options, ...rest } = question as Record<string, unknown>;
    const { data: created, error: questionError } = await supabase
      .from("questions")
      .insert({ ...rest, assessment_id: copy.id })
      .select("id")
      .single();
    if (questionError || !created) return { error: "L'évaluation est copiée, mais pas toutes ses questions." };
    const rows = (options as Record<string, unknown>[]).map(({ id: _o, ref: _or, created_at: _oc, ...option }) => ({ ...option, question_id: created.id }));
    if (rows.length) {
      const { error: optionError } = await supabase.from("question_options").insert(rows);
      if (optionError) return { error: "L'évaluation est copiée, mais pas toutes ses propositions." };
    }
  }
  refreshAssessments();
  return { data: { id: copy.id as string } };
}

export type QuestionImport = { created: number; failed: ImportProblem[]; error?: string };

/** Ajoute à une évaluation des questions écrites une par ligne. */
export async function importQuestions(assessmentId: string, text: string): Promise<QuestionImport> {
  await requirePermission("assessments.manage");
  if (!uuid.safeParse(assessmentId).success || typeof text !== "string" || text.length > 200_000) {
    return { created: 0, failed: [], error: "Requête invalide." };
  }
  const { questions, problems } = parseQuestionList(text);
  const supabase = await createClient();
  const { data: assessment } = await supabase.from("assessments").select("id, module_id").eq("id", assessmentId).maybeSingle();
  if (!assessment) return { created: 0, failed: [], error: "Évaluation introuvable." };
  const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("assessment_id", assessmentId);

  const failed = [...problems];
  let created = 0;
  for (const question of questions) {
    const { data, error } = await supabase
      .from("questions")
      .insert({
        assessment_id: assessmentId,
        module_id: assessment.module_id,
        type: question.type,
        prompt: question.prompt,
        explanation: question.explanation,
        points: 1,
        difficulty: "facile",
        position: (count ?? 0) + created,
      })
      .select("id")
      .single();
    if (error || !data) {
      failed.push({ line: question.line, text: question.prompt, reason: "Question refusée par la base" });
      continue;
    }
    const { error: optionError } = await supabase
      .from("question_options")
      .insert(question.options.map((option, position) => ({ ...option, question_id: data.id, position })));
    if (optionError) {
      await supabase.from("questions").delete().eq("id", data.id);
      failed.push({ line: question.line, text: question.prompt, reason: "Propositions refusées par la base" });
      continue;
    }
    created += 1;
  }
  refreshAssessments();
  return { created, failed: failed.sort((a, b) => a.line - b.line) };
}
