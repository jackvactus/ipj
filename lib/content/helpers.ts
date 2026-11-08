import type { Difficulty, ExerciseKind, SeedAssessment, SeedExercise, SeedQuestion } from "./types";

/** Mélange déterministe : l'ordre des propositions reste stable entre deux seeds. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Question à choix unique. */
export function one(
  ref: string,
  prompt: string,
  correct: string,
  wrong: string[],
  explanation: string,
  illustration?: string,
): SeedQuestion {
  return {
    ref,
    type: "single",
    prompt,
    explanation,
    illustration,
    options: shuffled([{ label: correct, correct: true }, ...wrong.map((label) => ({ label }))], ref),
  };
}

/** Question à choix multiple. */
export function many(
  ref: string,
  prompt: string,
  correct: string[],
  wrong: string[],
  explanation: string,
  illustration?: string,
): SeedQuestion {
  return {
    ref,
    type: "multiple",
    prompt,
    explanation,
    illustration,
    options: shuffled(
      [...correct.map((label) => ({ label, correct: true })), ...wrong.map((label) => ({ label }))],
      ref,
    ),
  };
}

/** Question vrai ou faux. */
export function tf(ref: string, prompt: string, answer: boolean, explanation: string): SeedQuestion {
  return { ref, type: "true_false", prompt, answer, explanation };
}

/** QCM d'entraînement : libre, sans chronomètre ni limite de tentatives. */
export function practiceQuiz(slug: string, title: string, questions: SeedQuestion[]): SeedAssessment {
  return {
    ref: `quiz-${slug}`,
    kind: "quiz",
    title: `QCM d'entraînement — ${title}`,
    description: "Entraînez-vous librement, sans limite de temps ni de tentatives.",
    instructions: "Répondez à toutes les questions. La correction détaillée s'affiche après la validation.",
    durationMinutes: null,
    passScore: 70,
    maxAttempts: null,
    questionCount: null,
    shuffleOptions: true,
    questions,
  };
}

/** Évaluation de module : chronométrée, trois tentatives. */
export function moduleExam(
  slug: string,
  title: string,
  moduleNumber: number,
  questions: SeedQuestion[],
): SeedAssessment {
  return {
    ref: `exam-${slug}`,
    kind: "module_exam",
    title: `Évaluation — ${title}`,
    description: `Évaluation chronométrée du module ${moduleNumber}.`,
    instructions:
      "Vous disposez de 15 minutes. Vos réponses sont enregistrées automatiquement. Il faut obtenir au moins 70 % pour valider le module.",
    durationMinutes: 15,
    passScore: 70,
    maxAttempts: 3,
    questionCount: questions.length,
    shuffleOptions: true,
    questions,
  };
}

/** Questions de compréhension de fin de leçon : quelques secondes, sans enjeu. */
export function lessonCheck(lessonSlug: string, title: string, questions: SeedQuestion[]): SeedAssessment {
  return {
    ref: `check-${lessonSlug}`,
    kind: "lesson_check",
    title: `Compréhension — ${title}`,
    description: "Vérifiez que vous avez bien compris la leçon.",
    instructions: "Ces questions ne comptent pas dans vos résultats : elles servent à vous assurer que tout est clair.",
    durationMinutes: null,
    passScore: 50,
    maxAttempts: null,
    questionCount: null,
    shuffleOptions: true,
    questions,
  };
}

/** Rattache une question d'évaluation à la leçon à revoir en cas d'erreur, avec son niveau. */
export const at =
  (lessonSlug: string, difficulty: Difficulty) =>
  (question: SeedQuestion): SeedQuestion => ({ ...question, lessonSlug, difficulty });

/** Exercice corrigé, avec son objectif et son niveau. */
export function ex(
  ref: string,
  kind: ExerciseKind,
  difficulty: Difficulty,
  title: string,
  objective: string,
  instructions: string,
  correction: string,
): SeedExercise {
  return { ref, kind, difficulty, title, objective, instructions, correction };
}
