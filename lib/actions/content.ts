"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_PROGRAM_TAG } from "@/lib/public-program";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { isPhotoKey } from "@/lib/content/photos";
import { createClient } from "@/lib/supabase/server";

export type Result<T = unknown> = { error?: string; data?: T };

const uuid = z.string().uuid();
const title = z.string().trim().min(2, "Le titre est trop court.").max(200);
const text = z.string().trim().max(2000).nullable();
const lines = z.array(z.string().trim().min(1).max(300)).max(20);
const difficulty = z.enum(["facile", "moyen", "difficile"]);
const cover = z.string().max(60).nullable().refine((v): boolean => v === null || isPhotoKey(v), "Photo inconnue.");

function slugify(value: string) {
  const slug = value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return slug || "element";
}

const uniqueSuffix = () => Math.random().toString(36).slice(2, 7);

function refresh() {
  revalidateTag(PUBLIC_PROGRAM_TAG);
  revalidatePath("/admin/contenus", "layout");
  revalidatePath("/admin/formations");
  revalidatePath("/etudiant", "layout");
  revalidatePath("/apprendre", "layout");
  revalidatePath("/", "page");
  revalidatePath("/programme");
  revalidatePath("/formation");
}

function refreshAssessments() {
  revalidateTag(PUBLIC_PROGRAM_TAG);
  revalidatePath("/admin/evaluations", "layout");
  revalidatePath("/etudiant/evaluations");
}

function refreshResources() {
  revalidatePath("/admin/ressources");
  revalidatePath("/etudiant/ressources", "layout");
  revalidatePath("/apprendre", "layout");
}

const failure = (error: { code?: string } | null) =>
  error?.code === "23505" ? "Cet identifiant est déjà utilisé." : "L'enregistrement a échoué.";

/* Formations */

const formationSchema = z.object({
  id: uuid.optional(),
  title,
  subtitle: z.string().trim().max(200).nullable(),
  description: text,
  level: z.string().trim().max(60).nullable(),
  estimated_hours: z.number().min(0).max(1000).nullable(),
  cover_image: cover,
  is_published: z.boolean(),
});

export async function saveFormation(input: z.infer<typeof formationSchema>): Promise<Result<{ id: string }>> {
  await requirePermission("content.manage");
  const parsed = formationSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();

  if (id) {
    const { error } = await supabase.from("formations").update(values).eq("id", id);
    if (error) return { error: failure(error) };
    refresh();
    return { data: { id } };
  }
  const { count } = await supabase.from("formations").select("id", { count: "exact", head: true });
  const { data, error } = await supabase
    .from("formations")
    .insert({ ...values, slug: `${slugify(values.title)}-${uniqueSuffix()}`, position: count ?? 0 })
    .select("id")
    .single();
  if (error) return { error: failure(error) };
  refresh();
  return { data: { id: data.id } };
}

export async function deleteFormation(id: string): Promise<Result> {
  await requirePermission("content.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const supabase = await createClient();

  // La suppression efface en cascade : on refuse dès qu'un étudiant a des résultats.
  const [{ count: certificates }, { count: attempts }] = await Promise.all([
    supabase.from("certificates").select("id", { count: "exact", head: true }).eq("formation_id", id),
    supabase.from("attempts").select("id, assessments!inner (formation_id)", { count: "exact", head: true }).eq("assessments.formation_id", id),
  ]);
  if ((certificates ?? 0) > 0 || (attempts ?? 0) > 0) {
    return { error: "Cette formation ne peut pas être supprimée : des étudiants y ont des résultats. Dépubliez-la plutôt." };
  }
  const { error } = await supabase.from("formations").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refresh();
  return {};
}

/* Modules */

const moduleSchema = z.object({
  id: uuid.optional(),
  formation_id: uuid,
  title,
  description: text,
  objectives: lines,
  illustration: z.string().max(60).nullable(),
  cover_image: cover,
  is_published: z.boolean(),
});

export async function saveModule(input: z.infer<typeof moduleSchema>): Promise<Result> {
  await requirePermission("content.manage");
  const parsed = moduleSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();

  if (id) {
    const { error } = await supabase.from("modules").update(values).eq("id", id);
    if (error) return { error: failure(error) };
  } else {
    const { count } = await supabase.from("modules").select("id", { count: "exact", head: true }).eq("formation_id", values.formation_id);
    const { error } = await supabase.from("modules").insert({
      ...values,
      slug: `${slugify(values.title)}-${uniqueSuffix()}`,
      position: count ?? 0,
    });
    if (error) return { error: failure(error) };
  }
  refresh();
  return {};
}

/* Chapitres */

const chapterSchema = z.object({
  id: uuid.optional(),
  module_id: uuid,
  title,
  description: text,
  is_published: z.boolean(),
});

export async function saveChapter(input: z.infer<typeof chapterSchema>): Promise<Result> {
  await requirePermission("content.manage");
  const parsed = chapterSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();

  if (id) {
    const { error } = await supabase.from("chapters").update(values).eq("id", id);
    if (error) return { error: failure(error) };
  } else {
    const { count } = await supabase.from("chapters").select("id", { count: "exact", head: true }).eq("module_id", values.module_id);
    const { error } = await supabase.from("chapters").insert({
      ...values,
      slug: `${slugify(values.title)}-${uniqueSuffix()}`,
      position: count ?? 0,
    });
    if (error) return { error: failure(error) };
  }
  refresh();
  return {};
}

/* Leçons */

export async function createLesson(chapterId: string, lessonTitle: string): Promise<Result<{ id: string }>> {
  await requirePermission("content.manage");
  const parsed = z.object({ chapterId: uuid, title }).safeParse({ chapterId, title: lessonTitle });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("chapter_id", chapterId);
  const { data, error } = await supabase
    .from("lessons")
    .insert({
      chapter_id: chapterId,
      title: parsed.data.title,
      slug: `${slugify(parsed.data.title)}-${uniqueSuffix()}`,
      position: count ?? 0,
      is_published: false,
    })
    .select("id")
    .single();
  if (error) return { error: failure(error) };
  refresh();
  return { data: { id: data.id } };
}

const lessonSchema = z.object({
  id: uuid,
  title,
  summary: text,
  objectives: lines,
  body: z.string().max(100_000),
  recap: z.string().max(10_000).nullable(),
  definitions: z.array(z.object({ term: z.string().trim().min(1).max(120), definition: z.string().trim().min(1).max(600) })).max(30),
  examples: z.string().max(10_000).nullable(),
  pitfalls: z.string().max(10_000).nullable(),
  source_pages: z.string().trim().max(60).nullable(),
  duration_minutes: z.number().int().min(1).max(600),
  is_published: z.boolean(),
});

export async function saveLesson(input: z.infer<typeof lessonSchema>): Promise<Result> {
  await requirePermission("content.manage");
  const parsed = lessonSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const { error } = await (await createClient()).from("lessons").update(values).eq("id", id);
  if (error) return { error: failure(error) };
  refresh();
  return {};
}

/* Exercices */

const exerciseSchema = z.object({
  id: uuid.optional(),
  lesson_id: uuid,
  kind: z.enum(["comprehension", "manipulation", "identification", "classement", "reconnaissance", "situation"]),
  title,
  objective: z.string().trim().max(300).nullable(),
  difficulty,
  instructions: z.string().trim().min(5, "Les consignes sont trop courtes.").max(20_000),
  correction: z.string().trim().min(2, "La correction est obligatoire.").max(20_000),
});

export async function saveExercise(input: z.infer<typeof exerciseSchema>): Promise<Result> {
  await requirePermission("content.manage");
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, correction, ...values } = parsed.data;
  const supabase = await createClient();

  let exerciseId = id;
  if (id) {
    const { error } = await supabase.from("exercises").update(values).eq("id", id);
    if (error) return { error: failure(error) };
  } else {
    const { count } = await supabase.from("exercises").select("id", { count: "exact", head: true }).eq("lesson_id", values.lesson_id);
    const { data, error } = await supabase.from("exercises").insert({ ...values, position: count ?? 0 }).select("id").single();
    if (error) return { error: failure(error) };
    exerciseId = data.id;
  }
  const { error } = await supabase.from("exercise_solutions").upsert({ exercise_id: exerciseId, correction }, { onConflict: "exercise_id" });
  if (error) return { error: failure(error) };
  refresh();
  return {};
}

/* Opérations communes */

const TABLES = ["modules", "chapters", "lessons", "exercises"] as const;
const tableSchema = z.enum(TABLES);
type Table = (typeof TABLES)[number];

const PARENT: Record<Table, string> = {
  modules: "formation_id",
  chapters: "module_id",
  lessons: "chapter_id",
  exercises: "lesson_id",
};

export async function deleteItem(table: Table, id: string): Promise<Result> {
  await requirePermission("content.manage");
  if (!tableSchema.safeParse(table).success || !uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from(table).delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refresh();
  return {};
}

const publishable = z.enum(["formations", "modules", "chapters", "lessons"]);

export async function togglePublished(
  table: z.infer<typeof publishable>,
  id: string,
  value: boolean,
): Promise<Result> {
  await requirePermission("content.manage");
  if (!publishable.safeParse(table).success || !uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from(table).update({ is_published: value }).eq("id", id);
  if (error) return { error: "La modification a échoué." };
  refresh();
  return {};
}

/** Échange la position d'un élément avec son voisin. */
export async function moveItem(table: Table, id: string, direction: "up" | "down"): Promise<Result> {
  await requirePermission("content.manage");
  if (!tableSchema.safeParse(table).success || !uuid.safeParse(id).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const parent = PARENT[table];

  const { data: current } = await supabase.from(table).select(`id, position, ${parent}`).eq("id", id).single();
  if (!current) return { error: "Élément introuvable." };
  const row = current as unknown as Record<string, string | number>;

  const { data: siblings } = await supabase.from(table).select("id, position").eq(parent, row[parent]).order("position").order("id");
  const list = (siblings ?? []) as { id: string; position: number }[];
  const index = list.findIndex((s) => s.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= list.length) return {};

  [list[index], list[target]] = [list[target], list[index]];
  // Réécrit des positions contiguës pour corriger d'éventuels doublons.
  const results = await Promise.all(
    list.map((s, position) => (s.position === position ? null : supabase.from(table).update({ position }).eq("id", s.id))),
  );
  if (results.some((r) => r?.error)) return { error: "Le déplacement a échoué." };
  refresh();
  return {};
}

/* Évaluations */

const dateTime = z.string().datetime({ offset: true }).nullable();

const assessmentSchema = z
  .object({
    id: uuid.optional(),
    formation_id: uuid,
    module_id: uuid.nullable(),
    lesson_id: uuid.nullable(),
    kind: z.enum(["quiz", "module_exam", "intermediate", "final_exam", "lesson_check"]),
    title,
    description: text,
    instructions: text,
    duration_minutes: z.number().int().min(1).max(600).nullable(),
    pass_score: z.number().int().min(0).max(100),
    max_attempts: z.number().int().min(1).max(100).nullable(),
    question_count: z.number().int().min(1).max(500).nullable(),
    difficulty: difficulty.nullable(),
    shuffle_questions: z.boolean(),
    shuffle_options: z.boolean(),
    show_corrections: z.boolean(),
    opens_at: dateTime,
    closes_at: dateTime,
    grants_certificate: z.boolean(),
    requires_module_exams: z.boolean(),
    is_published: z.boolean(),
    module_ids: z.array(uuid).max(100),
  })
  .superRefine((a, ctx) => {
    if (a.opens_at && a.closes_at && new Date(a.opens_at) >= new Date(a.closes_at)) {
      ctx.addIssue({ code: "custom", message: "La date de fermeture doit suivre la date d'ouverture." });
    }
    if ((a.kind === "quiz" || a.kind === "module_exam" || a.kind === "lesson_check") && !a.module_id) {
      ctx.addIssue({ code: "custom", message: "Choisissez le module concerné." });
    }
    if (a.kind === "lesson_check" && !a.lesson_id) {
      ctx.addIssue({ code: "custom", message: "Choisissez la leçon concernée." });
    }
  });

export async function saveAssessment(input: z.infer<typeof assessmentSchema>): Promise<Result<{ id: string }>> {
  await requirePermission("assessments.manage");
  const parsed = assessmentSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, module_ids: moduleIds, ...values } = parsed.data;
  const supabase = await createClient();

  let assessmentId = id;
  if (id) {
    const { error } = await supabase.from("assessments").update(values).eq("id", id);
    if (error) return { error: failure(error) };
  } else {
    const { data, error } = await supabase.from("assessments").insert({ ...values, position: 900 }).select("id").single();
    if (error) return { error: failure(error) };
    assessmentId = data.id;
  }

  const { error: clearError } = await supabase.from("assessment_modules").delete().eq("assessment_id", assessmentId!);
  if (clearError) return { error: failure(clearError) };
  if (moduleIds.length > 0) {
    const { error } = await supabase
      .from("assessment_modules")
      .insert(moduleIds.map((module_id) => ({ assessment_id: assessmentId, module_id })));
    if (error) return { error: failure(error) };
  }
  refreshAssessments();
  return { data: { id: assessmentId! } };
}

export async function deleteAssessment(id: string): Promise<Result> {
  await requirePermission("assessments.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("assessments").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refreshAssessments();
  return {};
}

const questionSchema = z
  .object({
    id: uuid.optional(),
    assessment_id: uuid,
    type: z.enum(["single", "multiple", "true_false"]),
    prompt: z.string().trim().min(3, "L'énoncé est trop court.").max(2000),
    explanation: z.string().trim().max(2000).nullable(),
    illustration: z.string().max(60).nullable(),
    points: z.number().min(0.25).max(100),
    difficulty,
    module_id: uuid.nullable(),
    lesson_id: uuid.nullable(),
    options: z
      .array(z.object({ id: uuid.optional(), label: z.string().trim().min(1, "Une proposition est vide.").max(500), is_correct: z.boolean() }))
      .min(2, "Il faut au moins deux propositions.")
      .max(10),
  })
  .superRefine((q, ctx) => {
    const correct = q.options.filter((o) => o.is_correct).length;
    if (correct === 0) ctx.addIssue({ code: "custom", message: "Indiquez au moins une bonne réponse." });
    if (q.type !== "multiple" && correct !== 1) ctx.addIssue({ code: "custom", message: "Une seule bonne réponse est attendue." });
  });

export async function saveQuestion(input: z.infer<typeof questionSchema>): Promise<Result> {
  await requirePermission("assessments.manage");
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, options, ...values } = parsed.data;
  const supabase = await createClient();

  let questionId = id;
  if (id) {
    const { error } = await supabase.from("questions").update(values).eq("id", id);
    if (error) return { error: failure(error) };
  } else {
    const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("assessment_id", values.assessment_id);
    const { data, error } = await supabase.from("questions").insert({ ...values, position: count ?? 0 }).select("id").single();
    if (error) return { error: failure(error) };
    questionId = data.id;
  }

  // Les identifiants existants sont conservés : l'historique des réponses reste lisible.
  const keep = options.filter((o) => o.id).map((o) => o.id as string);
  const remove = supabase.from("question_options").delete().eq("question_id", questionId!);
  const { error: removeError } = keep.length ? await remove.not("id", "in", `(${keep.join(",")})`) : await remove;
  if (removeError) return { error: failure(removeError) };

  for (const [position, option] of options.entries()) {
    const row = { question_id: questionId, label: option.label, is_correct: option.is_correct, position };
    const { error } = option.id
      ? await supabase.from("question_options").update(row).eq("id", option.id)
      : await supabase.from("question_options").insert(row);
    if (error) return { error: failure(error) };
  }
  refreshAssessments();
  return {};
}

export async function deleteQuestion(id: string): Promise<Result> {
  await requirePermission("assessments.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("questions").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refreshAssessments();
  return {};
}

/* Ressources */

const resourceFields = {
  title,
  description: text,
  kind: z.enum(["pdf", "document", "image", "video", "link", "other"]),
  storage_path: z.string().max(300).regex(/^[\w./-]+$/).nullable(),
  external_url: z.string().url().startsWith("https://", "L'adresse doit commencer par https://").nullable(),
  file_size: z.number().int().nonnegative().nullable(),
  mime_type: z.string().max(120).nullable(),
  is_official_support: z.boolean(),
  module_id: uuid.nullable(),
  lesson_id: uuid.nullable(),
  allow_download: z.boolean(),
  audience: z.enum(["all", "staff"]),
};

const resourceSchema = z
  .object(resourceFields)
  .refine((r) => r.storage_path || r.external_url, "Ajoutez un fichier ou une adresse.");

export async function createResource(input: z.infer<typeof resourceSchema>): Promise<Result> {
  const profile = await requirePermission("resources.manage");
  const parsed = resourceSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await (await createClient()).from("resources").insert({ ...parsed.data, created_by: profile.id });
  if (error) return { error: failure(error) };
  refreshResources();
  return {};
}

const resourceUpdateSchema = z
  .object({ id: uuid, ...resourceFields })
  .refine((r) => r.storage_path || r.external_url, "Ajoutez un fichier ou une adresse.");

/** Modifie une ressource. Si son fichier a été remplacé, l'ancien est retiré du stockage. */
export async function updateResource(input: z.infer<typeof resourceUpdateSchema>): Promise<Result> {
  await requirePermission("resources.manage");
  const parsed = resourceUpdateSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();
  const { data: previous } = await supabase.from("resources").select("storage_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("resources").update(values).eq("id", id);
  if (error) return { error: failure(error) };
  if (previous?.storage_path && previous.storage_path !== values.storage_path) {
    await supabase.storage.from("resources").remove([previous.storage_path]);
  }
  refreshResources();
  return {};
}

export async function setResourcePublished(id: string, value: boolean): Promise<Result> {
  await requirePermission("resources.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("resources").update({ is_published: value }).eq("id", id);
  if (error) return { error: "La modification a échoué." };
  refreshResources();
  return {};
}

export async function deleteResource(id: string): Promise<Result> {
  await requirePermission("resources.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data } = await supabase.from("resources").select("storage_path").eq("id", id).maybeSingle();
  if (data?.storage_path) {
    const { error } = await supabase.storage.from("resources").remove([data.storage_path]);
    if (error) return { error: "Le fichier n'a pas pu être supprimé." };
  }
  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refreshResources();
  return {};
}
