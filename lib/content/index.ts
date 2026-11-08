import { m01 } from "./modules/m01-histoire";
import { m02 } from "./modules/m02-ordinateur";
import { m03 } from "./modules/m03-algorithme";
import { m04 } from "./modules/m04-langage-c";
import { m05 } from "./modules/m05-donnees";
import { m06 } from "./modules/m06-conditions";
import { m07 } from "./modules/m07-boucles";
import { m08 } from "./modules/m08-tableaux";
import { m09 } from "./modules/m09-types";
import { m10 } from "./modules/m10-bases-de-donnees";
import { m11 } from "./modules/m11-algebre";
import { m12 } from "./modules/m12-select";
import { m13 } from "./modules/m13-jointures";
import { m14 } from "./modules/m14-agregation";
import { m15 } from "./modules/m15-conception";
import { m16 } from "./modules/m16-revision";
import { FORMATION_SLUG } from "./slug";
import type { SeedAssessment, SeedFormation, SeedModule } from "./types";

export { FORMATION_SLUG } from "./slug";

/**
 * La formation « Algorithmique et bases de données », construite à partir de deux supports :
 *  - le polycopié « Algorithmique et Structures de Données I » (Dr H. Bouziane, USTO-MB),
 *    modules 1 à 9 (pages notées « ASD1 » dans les leçons) ;
 *  - le cours « Bases de données relationnelles et langage SQL », modules 10 à 15
 *    (pages notées « SQL »).
 * Le module 16 rassemble des exercices de révision.
 */
const withShuffle = (assessment: SeedAssessment | undefined) => (assessment ? { ...assessment, shuffleOptions: true } : undefined);

const modules: SeedModule[] = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12, m13, m14, m15, m16].map((m) => ({
  ...m,
  quiz: withShuffle(m.quiz),
  exam: withShuffle(m.exam),
}));

/** Modules évalués : ils alimentent les examens transversaux. */
const evaluated = modules.filter((m) => m.exam).map((m) => m.slug);

/** Les neuf modules d'algorithmique et de programmation en C. */
const algorithmique = evaluated.slice(0, 9);

export const formation: SeedFormation = {
  slug: FORMATION_SLUG,
  title: "Algorithmique et bases de données",
  subtitle: "Algorithmique, langage C et SQL",
  description:
    "De l'algorithme au programme C, puis des tables aux requêtes SQL : une formation complète, fidèle aux supports de cours, avec des traces pas à pas, des programmes commentés et un bac à sable SQL pour exécuter chaque requête.",
  level: "Licence 1 · Ingénieur 1re année",
  estimatedHours: 45,
  coverImage: "salle-informatique",
  modules,
  intermediateExam: {
    ref: "evaluation-intermediaire",
    questionPrefix: "inter",
    kind: "intermediate",
    title: "Évaluation intermédiaire — Algorithmique et langage C",
    description: "Faites le point sur la première partie : de l'histoire de l'informatique aux types personnalisés en C (modules 1 à 9).",
    instructions:
      "Vous disposez de 40 minutes pour répondre à 25 questions tirées au sort parmi les modules 1 à 9. Vos réponses sont enregistrées automatiquement. Il faut obtenir au moins 70 % pour réussir.",
    durationMinutes: 40,
    passScore: 70,
    maxAttempts: 3,
    questionCount: 25,
    shuffleOptions: true,
    modules: algorithmique,
  },
  finalExam: {
    ref: "examen-final",
    questionPrefix: "final",
    kind: "final_exam",
    title: "Examen final — Algorithmique et bases de données",
    description: "Évaluation finale portant sur l'ensemble de la formation : algorithmique, langage C, bases de données et SQL.",
    instructions:
      "Vous disposez de 60 minutes pour répondre à 40 questions tirées au sort parmi les quinze modules évalués. Vos réponses sont enregistrées automatiquement. Une note d'au moins 70 % donne droit à l'attestation de réussite.",
    durationMinutes: 60,
    passScore: 70,
    maxAttempts: 3,
    questionCount: 40,
    shuffleOptions: true,
    grantsCertificate: true,
    modules: evaluated,
  },
};
