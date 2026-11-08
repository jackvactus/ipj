/**
 * Modèle du contenu pédagogique « source ». Il est injecté en base par
 * `npm run db:seed` ; ensuite, la base devient la référence et les contenus
 * sont modifiables depuis l'espace d'administration.
 *
 * Conventions Markdown utilisées dans les leçons (voir components/course/markdown.tsx) :
 *  - ![Légende](illus:cle)              → schéma vectoriel animé
 *  - ![Légende](photo:cle)              → photographie (lib/content/photos.ts)
 *  - ![Titre](widget:cle)                → entraînement interactif (souris, clavier)
 *  - :::attention / :::info / :::astuce → encadrés pédagogiques (fermés par :::)
 *  - :::miseajour                       → actualisation (ajout, absent du PDF)
 *  - :::complement                      → complément pédagogique (ajout, absent du PDF)
 *  - [[Texte]]                          → touche du clavier ou bouton à l'écran
 */

export type Difficulty = "facile" | "moyen" | "difficile";

export type ExerciseKind =
  | "comprehension"
  | "manipulation"
  | "identification"
  | "classement"
  | "reconnaissance"
  | "situation";

export type SeedExercise = {
  ref: string;
  kind: ExerciseKind;
  title: string;
  instructions: string;
  correction: string;
  objective?: string;
  difficulty?: Difficulty;
};

export type Definition = { term: string; definition: string };

export type SeedLesson = {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  durationMinutes: number;
  /** Pages du support PDF d'origine dont la leçon est issue. */
  sourcePages: string;
  body: string;
  recap: string;
  exercises: SeedExercise[];
  definitions?: Definition[];
  examples?: string;
  pitfalls?: string;
  /** Questions de compréhension de fin de leçon. */
  check?: SeedQuestion[];
};

export type SeedChapter = {
  slug: string;
  title: string;
  description: string;
  lessons: SeedLesson[];
};

type QuestionBase = {
  ref: string;
  prompt: string;
  illustration?: string;
  explanation: string;
  points?: number;
  difficulty?: Difficulty;
  /** Leçon à revoir si la question est manquée. */
  lessonSlug?: string;
};

export type SeedChoiceQuestion = QuestionBase & {
  type: "single" | "multiple";
  options: { label: string; correct?: boolean }[];
};

export type SeedTrueFalseQuestion = QuestionBase & {
  type: "true_false";
  answer: boolean;
};

export type SeedQuestion = SeedChoiceQuestion | SeedTrueFalseQuestion;

export type AssessmentKind = "quiz" | "module_exam" | "final_exam" | "lesson_check" | "intermediate";

export type SeedAssessment = {
  ref: string;
  kind: AssessmentKind;
  title: string;
  description: string;
  instructions: string;
  durationMinutes: number | null;
  passScore: number;
  maxAttempts: number | null;
  questionCount: number | null;
  shuffleOptions?: boolean;
  grantsCertificate?: boolean;
  questions: SeedQuestion[];
};

export type SeedModule = {
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  illustration: string;
  coverImage?: string;
  chapters: SeedChapter[];
  /** Absents du module de révision, qui ne propose que des exercices. */
  quiz?: SeedAssessment;
  exam?: SeedAssessment;
};

export type TransversalExam = Omit<SeedAssessment, "questions"> & {
  /** Slugs des modules dont les questions d'évaluation sont reprises. */
  modules: string[];
  /** Préfixe des références de questions : une relance du seed retrouve ainsi les mêmes questions. */
  questionPrefix: string;
};

export type SeedFormation = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: string;
  estimatedHours: number;
  coverImage?: string;
  modules: SeedModule[];
  intermediateExam: TransversalExam;
  finalExam: TransversalExam;
};
