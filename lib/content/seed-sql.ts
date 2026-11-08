import { lessonCheck } from "./helpers";
import { CALLOUT_KINDS, ILLUSTRATION_KEYS, WIDGET_KEYS } from "./illustration-keys";
import { isFigureKey } from "./figures";
import { isPhotoKey } from "./photos";
import type { SeedAssessment, SeedFormation, SeedModule, SeedQuestion, TransversalExam } from "./types";

/** Littéral SQL sûr (standard_conforming_strings = on). */
export function lit(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Nombre invalide : ${value}`);
    return String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value.includes("\u0000")) throw new Error("Caractère NUL interdit");
  return `'${value.replace(/'/g, "''")}'`;
}

function textArray(values: string[]): string {
  return values.length === 0 ? "'{}'::text[]" : `array[${values.map(lit).join(", ")}]::text[]`;
}

const REF = /^[a-z0-9-]+$/;

/** Contrôles d'intégrité du contenu avant injection. Renvoie la liste des erreurs. */
export function validateFormation(f: SeedFormation): string[] {
  const errors: string[] = [];
  const lessonSlugs = new Set<string>();
  const refs = new Set<string>();
  const known = new Set<string>(ILLUSTRATION_KEYS);

  const registerRef = (ref: string, where: string) => {
    if (!REF.test(ref)) errors.push(`${where} : référence invalide « ${ref} »`);
    if (refs.has(ref)) errors.push(`${where} : référence dupliquée « ${ref} »`);
    refs.add(ref);
  };

  const checkMarkdown = (md: string, where: string) => {
    for (const m of md.matchAll(/!\[[^\]]*\]\(illus:([a-z0-9-]+)\)/g)) {
      if (!known.has(m[1])) errors.push(`${where} : illustration inconnue « ${m[1]} »`);
    }
    for (const m of md.matchAll(/!\[[^\]]*\]\(photo:([a-z0-9-]+)\)/g)) {
      if (!isPhotoKey(m[1])) errors.push(`${where} : photo inconnue « ${m[1]} »`);
    }
    for (const m of md.matchAll(/!\[[^\]]*\]\(figure:([a-z0-9-]+)\)/g)) {
      if (!isFigureKey(m[1])) errors.push(`${where} : figure inconnue « ${m[1]} »`);
    }
    for (const m of md.matchAll(/!\[[^\]]*\]\(widget:([a-z0-9-]+)\)/g)) {
      if (!WIDGET_KEYS.includes(m[1])) errors.push(`${where} : entraînement inconnu « ${m[1]} »`);
    }
    const open = md.match(/^:::[a-z]+\s*$/gm)?.length ?? 0;
    const close = md.match(/^:::\s*$/gm)?.length ?? 0;
    if (open !== close) errors.push(`${where} : encadré ::: non refermé`);
    for (const m of md.matchAll(/^:::([a-z]+)\s*$/gm)) {
      if (!CALLOUT_KINDS.includes(m[1])) errors.push(`${where} : encadré inconnu « ${m[1]} »`);
    }
  };

  const checkQuestion = (q: SeedQuestion, where: string) => {
    registerRef(q.ref, where);
    if (q.prompt.trim().length < 3) errors.push(`${where}/${q.ref} : énoncé vide`);
    if (!q.explanation.trim()) errors.push(`${where}/${q.ref} : explication manquante`);
    if (q.illustration && !known.has(q.illustration)) errors.push(`${where}/${q.ref} : illustration inconnue`);
    if (q.type === "true_false") return;
    if (q.options.length < 2) errors.push(`${where}/${q.ref} : au moins deux propositions`);
    const correct = q.options.filter((o) => o.correct).length;
    if (q.type === "single" && correct !== 1) errors.push(`${where}/${q.ref} : choix unique avec ${correct} bonne(s) réponse(s)`);
    if (q.type === "multiple" && correct < 1) errors.push(`${where}/${q.ref} : choix multiple sans bonne réponse`);
    const labels = new Set(q.options.map((o) => o.label.trim().toLowerCase()));
    if (labels.size !== q.options.length) errors.push(`${where}/${q.ref} : propositions en double`);
  };

  const checkAssessment = (a: SeedAssessment, where: string) => {
    registerRef(a.ref, where);
    if (a.questions.length === 0) errors.push(`${where} : aucune question`);
    if (a.questionCount !== null && a.questionCount > a.questions.length)
      errors.push(`${where} : questionCount (${a.questionCount}) > nombre de questions (${a.questions.length})`);
    a.questions.forEach((q) => checkQuestion(q, where));
  };

  if (!REF.test(f.slug)) errors.push("formation : slug invalide");
  if (f.coverImage && !isPhotoKey(f.coverImage)) errors.push("formation : photo inconnue");

  const moduleSlugs = new Set<string>();
  for (const m of f.modules) {
    if (!REF.test(m.slug) || moduleSlugs.has(m.slug)) errors.push(`module ${m.slug} : slug invalide ou dupliqué`);
    moduleSlugs.add(m.slug);
    if (!known.has(m.illustration)) errors.push(`module ${m.slug} : illustration inconnue`);
    if (!isPhotoKey(m.coverImage)) errors.push(`module ${m.slug} : photo de couverture manquante`);

    const chapterSlugs = new Set<string>();
    for (const c of m.chapters) {
      if (!REF.test(c.slug) || chapterSlugs.has(c.slug)) errors.push(`chapitre ${c.slug} : slug invalide ou dupliqué`);
      chapterSlugs.add(c.slug);
      if (c.lessons.length === 0) errors.push(`chapitre ${c.slug} : aucune leçon`);
      for (const l of c.lessons) {
        const where = `leçon ${l.slug}`;
        if (!REF.test(l.slug) || lessonSlugs.has(l.slug)) errors.push(`${where} : slug invalide ou dupliqué`);
        lessonSlugs.add(l.slug);
        if (l.body.trim().length < 200) errors.push(`${where} : contenu trop court`);
        if (!l.recap.trim()) errors.push(`${where} : résumé manquant`);
        if (l.exercises.length === 0) errors.push(`${where} : aucun exercice`);
        if (!l.definitions?.length) errors.push(`${where} : définitions manquantes`);
        if (!l.examples?.trim()) errors.push(`${where} : exemple manquant`);
        if (!l.pitfalls?.trim()) errors.push(`${where} : erreurs courantes manquantes`);
        if ((l.check?.length ?? 0) < 2) errors.push(`${where} : questions de compréhension manquantes`);
        checkMarkdown(l.body, where);
        checkMarkdown(l.recap, `${where} (résumé)`);
        checkMarkdown(l.examples ?? "", `${where} (exemples)`);
        checkMarkdown(l.pitfalls ?? "", `${where} (erreurs)`);
        l.check?.forEach((q) => checkQuestion(q, `${where} (compréhension)`));
        for (const e of l.exercises) {
          registerRef(e.ref, `exercice de ${l.slug}`);
          checkMarkdown(e.instructions, `exercice ${e.ref}`);
          checkMarkdown(e.correction, `exercice ${e.ref}`);
          if (!e.objective?.trim()) errors.push(`exercice ${e.ref} : objectif manquant`);
          if (!e.difficulty) errors.push(`exercice ${e.ref} : niveau manquant`);
        }
      }
    }
    if (m.quiz) checkAssessment(m.quiz, `quiz ${m.slug}`);
    if (m.exam) checkAssessment(m.exam, `évaluation ${m.slug}`);
  }

  for (const m of f.modules) {
    for (const q of [...(m.quiz?.questions ?? []), ...(m.exam?.questions ?? [])]) {
      if (!q.lessonSlug) errors.push(`question ${q.ref} : leçon associée manquante`);
      else if (!lessonSlugs.has(q.lessonSlug)) errors.push(`question ${q.ref} : leçon inconnue « ${q.lessonSlug} »`);
      if (!q.difficulty) errors.push(`question ${q.ref} : difficulté manquante`);
    }
  }

  for (const exam of [f.intermediateExam, f.finalExam]) {
    registerRef(exam.ref, `examen ${exam.ref}`);
    const pool = poolOf(f, exam).length;
    if (exam.questionCount !== null && exam.questionCount > pool)
      errors.push(`examen ${exam.ref} : questionCount supérieur au nombre de questions disponibles (${pool})`);
    for (const slug of exam.modules) if (!moduleSlugs.has(slug)) errors.push(`examen ${exam.ref} : module inconnu « ${slug} »`);
  }
  return errors;
}

/** Reprend les questions d'évaluation des modules concernés (copies indépendantes). */
function poolOf(f: SeedFormation, exam: TransversalExam) {
  return f.modules
    .filter((m) => exam.modules.includes(m.slug))
    .flatMap((m) =>
      (m.exam?.questions ?? []).map((q) => ({
        question: { ...q, ref: `${exam.questionPrefix}-${q.ref}` },
        moduleSlug: m.slug,
      })),
    );
}

const moduleIdSql = (formationSlug: string, moduleSlug: string) =>
  `(select m.id from public.modules m join public.formations f on f.id = m.formation_id where f.slug = ${lit(formationSlug)} and m.slug = ${lit(moduleSlug)})`;

const lessonIdSql = (slug?: string) => (slug ? `(select id from public.lessons where slug = ${lit(slug)})` : "null");

function questionSql(q: SeedQuestion, assessmentRef: string, position: number, moduleSql: string): string[] {
  const out: string[] = [];
  out.push(
    `insert into public.questions (assessment_id, ref, type, prompt, illustration, explanation, points, difficulty, module_id, lesson_id, position)
values ((select id from public.assessments where ref = ${lit(assessmentRef)}), ${lit(q.ref)}, ${lit(q.type)}, ${lit(q.prompt)}, ${lit(q.illustration ?? null)}, ${lit(q.explanation)}, ${lit(q.points ?? 1)}, ${lit(q.difficulty ?? "facile")}, ${moduleSql}, ${lessonIdSql(q.lessonSlug)}, ${position})
on conflict (ref) do update set assessment_id = excluded.assessment_id, type = excluded.type, prompt = excluded.prompt,
  illustration = excluded.illustration, explanation = excluded.explanation, points = excluded.points,
  difficulty = excluded.difficulty, module_id = excluded.module_id, lesson_id = excluded.lesson_id, position = excluded.position;`,
  );
  const options =
    q.type === "true_false"
      ? [
          { ref: `${q.ref}-vrai`, label: "Vrai", correct: q.answer },
          { ref: `${q.ref}-faux`, label: "Faux", correct: !q.answer },
        ]
      : q.options.map((o, oi) => ({ ref: `${q.ref}-${oi + 1}`, label: o.label, correct: !!o.correct }));
  const values = options
    .map(
      (o, oi) =>
        `((select id from public.questions where ref = ${lit(q.ref)}), ${lit(o.ref)}, ${lit(o.label)}, ${lit(o.correct)}, ${oi})`,
    )
    .join(",\n  ");
  out.push(
    `insert into public.question_options (question_id, ref, label, is_correct, position) values
  ${values}
on conflict (ref) do update set question_id = excluded.question_id, label = excluded.label, is_correct = excluded.is_correct, position = excluded.position;`,
  );
  // Supprime d'éventuelles anciennes propositions qui n'existent plus dans la source.
  out.push(
    `delete from public.question_options where question_id = (select id from public.questions where ref = ${lit(q.ref)}) and (ref is null or ref not in (${options.map((o) => lit(o.ref)).join(", ")}));`,
  );
  return out;
}

type Scope = { formationSlug: string; moduleSlug?: string; lessonSlug?: string; position: number };

function assessmentHeaderSql(a: Omit<SeedAssessment, "questions">, scope: Scope): string {
  const formation = `(select id from public.formations where slug = ${lit(scope.formationSlug)})`;
  const moduleId = scope.moduleSlug ? moduleIdSql(scope.formationSlug, scope.moduleSlug) : "null";
  return `insert into public.assessments (formation_id, module_id, lesson_id, ref, kind, title, description, instructions, duration_minutes, pass_score, max_attempts, question_count, shuffle_options, grants_certificate, position)
values (${formation}, ${moduleId}, ${lessonIdSql(scope.lessonSlug)}, ${lit(a.ref)}, ${lit(a.kind)}, ${lit(a.title)}, ${lit(a.description)}, ${lit(a.instructions)}, ${lit(a.durationMinutes)}, ${lit(a.passScore)}, ${lit(a.maxAttempts)}, ${lit(a.questionCount)}, ${lit(a.shuffleOptions ?? false)}, ${lit(a.grantsCertificate ?? false)}, ${scope.position})
on conflict (ref) do update set formation_id = excluded.formation_id, module_id = excluded.module_id, lesson_id = excluded.lesson_id,
  kind = excluded.kind, title = excluded.title, description = excluded.description, instructions = excluded.instructions,
  duration_minutes = excluded.duration_minutes, pass_score = excluded.pass_score, max_attempts = excluded.max_attempts,
  question_count = excluded.question_count, shuffle_options = excluded.shuffle_options,
  grants_certificate = excluded.grants_certificate, position = excluded.position;`;
}

function assessmentSql(a: SeedAssessment, scope: Scope): string[] {
  const moduleSql = scope.moduleSlug ? moduleIdSql(scope.formationSlug, scope.moduleSlug) : "null";
  return [
    assessmentHeaderSql(a, scope),
    ...a.questions.flatMap((q, qi) => questionSql(q, a.ref, qi, moduleSql)),
  ];
}

function transversalSql(f: SeedFormation, exam: TransversalExam, position: number): string[] {
  const out = [assessmentHeaderSql(exam, { formationSlug: f.slug, position })];
  poolOf(f, exam).forEach(({ question, moduleSlug }, qi) => {
    out.push(...questionSql(question, exam.ref, qi, moduleIdSql(f.slug, moduleSlug)));
  });
  out.push(`delete from public.assessment_modules where assessment_id = (select id from public.assessments where ref = ${lit(exam.ref)});`);
  for (const slug of exam.modules) {
    out.push(
      `insert into public.assessment_modules (assessment_id, module_id) values ((select id from public.assessments where ref = ${lit(exam.ref)}), ${moduleIdSql(f.slug, slug)});`,
    );
  }
  return out;
}

function moduleSql(f: SeedFormation, m: SeedModule, mi: number): string[] {
  const out: string[] = [];
  const formation = `(select id from public.formations where slug = ${lit(f.slug)})`;
  out.push(
    `insert into public.modules (formation_id, slug, title, description, objectives, illustration, cover_image, position)
values (${formation}, ${lit(m.slug)}, ${lit(m.title)}, ${lit(m.description)}, ${textArray(m.objectives)}, ${lit(m.illustration)}, ${lit(m.coverImage ?? null)}, ${mi})
on conflict (formation_id, slug) do update set title = excluded.title, description = excluded.description,
  objectives = excluded.objectives, illustration = excluded.illustration, cover_image = excluded.cover_image, position = excluded.position;`,
  );
  const moduleId = moduleIdSql(f.slug, m.slug);
  m.chapters.forEach((c, ci) => {
    out.push(
      `insert into public.chapters (module_id, slug, title, description, position)
values (${moduleId}, ${lit(c.slug)}, ${lit(c.title)}, ${lit(c.description)}, ${ci})
on conflict (module_id, slug) do update set title = excluded.title, description = excluded.description, position = excluded.position;`,
    );
    const chapterId = `(select c.id from public.chapters c where c.module_id = ${moduleId} and c.slug = ${lit(c.slug)})`;
    c.lessons.forEach((l, li) => {
      out.push(
        `insert into public.lessons (chapter_id, slug, title, summary, objectives, body, recap, definitions, examples, pitfalls, source_pages, duration_minutes, position)
values (${chapterId}, ${lit(l.slug)}, ${lit(l.title)}, ${lit(l.summary)}, ${textArray(l.objectives)}, ${lit(l.body)}, ${lit(l.recap)}, ${lit(JSON.stringify(l.definitions ?? []))}::jsonb, ${lit(l.examples ?? null)}, ${lit(l.pitfalls ?? null)}, ${lit(l.sourcePages)}, ${lit(l.durationMinutes)}, ${li})
on conflict (slug) do update set chapter_id = excluded.chapter_id, title = excluded.title, summary = excluded.summary,
  objectives = excluded.objectives, body = excluded.body, recap = excluded.recap, definitions = excluded.definitions,
  examples = excluded.examples, pitfalls = excluded.pitfalls, source_pages = excluded.source_pages,
  duration_minutes = excluded.duration_minutes, position = excluded.position;`,
      );
      l.exercises.forEach((e, ei) => {
        out.push(
          `insert into public.exercises (lesson_id, ref, kind, title, instructions, objective, difficulty, position)
values ((select id from public.lessons where slug = ${lit(l.slug)}), ${lit(e.ref)}, ${lit(e.kind)}, ${lit(e.title)}, ${lit(e.instructions)}, ${lit(e.objective ?? null)}, ${lit(e.difficulty ?? "facile")}, ${ei})
on conflict (ref) do update set lesson_id = excluded.lesson_id, kind = excluded.kind, title = excluded.title,
  instructions = excluded.instructions, objective = excluded.objective, difficulty = excluded.difficulty, position = excluded.position;`,
          `insert into public.exercise_solutions (exercise_id, correction)
values ((select id from public.exercises where ref = ${lit(e.ref)}), ${lit(e.correction)})
on conflict (exercise_id) do update set correction = excluded.correction;`,
        );
      });
    });
  });
  return out;
}

/** Génère le SQL idempotent qui crée ou met à jour toute la formation. */
export function buildSeedSql(f: SeedFormation): string {
  const errors = validateFormation(f);
  if (errors.length) throw new Error("Contenu invalide :\n- " + errors.join("\n- "));

  const out: string[] = ["set local app.skip_audit = 'on';"];
  out.push(
    `insert into public.formations (slug, title, subtitle, description, level, estimated_hours, cover_image, is_published, position)
values (${lit(f.slug)}, ${lit(f.title)}, ${lit(f.subtitle)}, ${lit(f.description)}, ${lit(f.level)}, ${lit(f.estimatedHours)}, ${lit(f.coverImage ?? null)}, true, 0)
on conflict (slug) do update set title = excluded.title, subtitle = excluded.subtitle, description = excluded.description,
  level = excluded.level, estimated_hours = excluded.estimated_hours, cover_image = excluded.cover_image;`,
  );

  // Tous les modules et leçons d'abord : les questions pointent vers les leçons.
  f.modules.forEach((m, mi) => out.push(...moduleSql(f, m, mi)));

  let position = 0;
  f.modules.forEach((m) => {
    for (const a of [m.quiz, m.exam]) {
      if (a) out.push(...assessmentSql(a, { formationSlug: f.slug, moduleSlug: m.slug, position: position++ }));
    }
    for (const c of m.chapters) {
      for (const l of c.lessons) {
        if (!l.check?.length) continue;
        const check = lessonCheck(l.slug, l.title, l.check.map((q) => ({ ...q, lessonSlug: l.slug })));
        out.push(...assessmentSql(check, { formationSlug: f.slug, moduleSlug: m.slug, lessonSlug: l.slug, position: position++ }));
      }
    }
  });

  out.push(...transversalSql(f, f.intermediateExam, 5000));
  out.push(...transversalSql(f, f.finalExam, 5001));
  return out.join("\n\n") + "\n";
}
