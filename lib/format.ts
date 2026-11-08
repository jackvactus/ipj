import type { ActivityType, AssessmentKind, Difficulty, ExerciseKind, Permission } from "@/lib/types";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

export const formatDate = (value: string | null | undefined) => (value ? dateFormat.format(new Date(value)) : "—");
export const formatDateTime = (value: string | null | undefined) =>
  value ? dateTimeFormat.format(new Date(value)) : "—";

export function formatScore(value: number | string | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${String(rest).padStart(2, "0")}` : `${hours} h`;
}

export function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return "";
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} Ko`;
  return `${(bytes / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

/** « il y a 3 jours », pour les dernières activités. */
export function formatRelative(value: string | null | undefined, now = Date.now()) {
  if (!value) return "—";
  const minutes = Math.round((now - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `il y a ${days} jour${days > 1 ? "s" : ""}`;
  return formatDate(value);
}

export const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count.toLocaleString("fr-FR")} ${count > 1 ? pluralForm : singular}`;

export const ROLE_LABELS = { admin: "Administrateur", teacher: "Enseignant", student: "Étudiant" } as const;

export const KIND_LABELS: Record<AssessmentKind, string> = {
  quiz: "QCM d'entraînement",
  module_exam: "Évaluation de module",
  intermediate: "Évaluation intermédiaire",
  final_exam: "Examen final",
  lesson_check: "Questions de compréhension",
};

export const EXERCISE_KIND_LABELS: Record<ExerciseKind, string> = {
  comprehension: "Compréhension",
  manipulation: "Pratique",
  identification: "Identification",
  classement: "Classement",
  reconnaissance: "Reconnaissance",
  situation: "Mise en situation",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facile: "Facile",
  moyen: "Moyen",
  difficile: "Difficile",
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  "lesson.started": "Leçon commencée",
  "lesson.completed": "Leçon terminée",
  "exercise.completed": "Exercice réalisé",
  "attempt.submitted": "Évaluation passée",
  "certificate.issued": "Attestation obtenue",
};

export const PERMISSION_LABELS: Record<Permission, { label: string; description: string }> = {
  "content.manage": { label: "Gérer les cours", description: "Créer et modifier les formations, modules, leçons et exercices." },
  "assessments.manage": { label: "Gérer les évaluations", description: "Créer et modifier les QCM, les examens et leurs questions." },
  "resources.manage": { label: "Gérer les ressources", description: "Ajouter, remplacer et supprimer les documents." },
  "students.view_all": { label: "Voir tous les étudiants", description: "Suivre tous les étudiants, et pas seulement ceux qui sont attribués." },
  "messages.manage": { label: "Traiter les messages", description: "Lire, annoter et clôturer les messages du formulaire de contact." },
  "announcements.manage": { label: "Publier des annonces", description: "Créer, planifier et retirer les annonces de la plateforme." },
  "certificates.manage": { label: "Gérer les attestations", description: "Consulter toutes les attestations, les révoquer et les rétablir." },
};
