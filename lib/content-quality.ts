export type QualityLesson = {
  id: string;
  title: string;
  body: string;
  summary: string | null;
  objectives: string[] | null;
  recap: string | null;
  definitions: unknown[] | null;
  duration_minutes: number;
  is_published: boolean;
  exercises: number;
};

export type QualityAssessment = {
  id: string;
  title: string;
  question_count: number | null;
  is_published: boolean;
  questions: number;
};

export type QualityQuestion = { id: string; prompt: string; assessment_id: string; explanation: string | null; lesson_id: string | null };

export type QualityIssue = {
  id: string;
  level: "bloquant" | "a_ameliorer";
  kind: "lecon" | "evaluation" | "question";
  title: string;
  problem: string;
  href: string;
};

const MIN_BODY = 200;

/** Passe le contenu en revue et liste ce qu'il faut corriger avant publication. */
export function auditContent(lessons: QualityLesson[], assessments: QualityAssessment[], questions: QualityQuestion[]) {
  const issues: QualityIssue[] = [];

  for (const lesson of lessons) {
    const add = (level: QualityIssue["level"], problem: string) =>
      issues.push({ id: `${lesson.id}-${problem}`, level, kind: "lecon", title: lesson.title, problem, href: `/admin/contenus/lecon/${lesson.id}` });
    if (lesson.body.trim().length < MIN_BODY) add(lesson.is_published ? "bloquant" : "a_ameliorer", "Le texte de la leçon est très court");
    if (!lesson.objectives?.length) add("a_ameliorer", "Aucun objectif");
    if (!lesson.summary?.trim()) add("a_ameliorer", "Aucun résumé");
    if (!lesson.recap?.trim()) add("a_ameliorer", "Aucune rubrique « À retenir »");
    if (!lesson.definitions?.length) add("a_ameliorer", "Aucune définition pour le glossaire");
    if (lesson.exercises === 0) add("a_ameliorer", "Aucun exercice");
  }

  for (const assessment of assessments) {
    const add = (level: QualityIssue["level"], problem: string) =>
      issues.push({ id: `${assessment.id}-${problem}`, level, kind: "evaluation", title: assessment.title, problem, href: `/admin/evaluations/${assessment.id}` });
    if (assessment.questions === 0) add(assessment.is_published ? "bloquant" : "a_ameliorer", "Aucune question");
    else if (assessment.question_count && assessment.questions < assessment.question_count) {
      add("bloquant", `${assessment.questions} questions pour ${assessment.question_count} demandées`);
    }
  }

  for (const question of questions) {
    const add = (problem: string) =>
      issues.push({ id: `${question.id}-${problem}`, level: "a_ameliorer", kind: "question", title: question.prompt, problem, href: `/admin/evaluations/${question.assessment_id}` });
    if (!question.explanation?.trim()) add("Aucune explication de la réponse");
    if (!question.lesson_id) add("Aucune leçon à revoir associée");
  }

  const weight = (issue: QualityIssue) => (issue.level === "bloquant" ? 0 : 1);
  return issues.sort((a, b) => weight(a) - weight(b));
}
