/**
 * Motivation de l'étudiant : points, niveaux, séries et succès. Tout est déduit
 * de son activité réelle ; ce module ne lit ni n'écrit rien en base.
 */

/** Même fuseau que les dates affichées (lib/format.ts). */
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
});

/** Jour civil au format AAAA-MM-JJ. */
export const dayKey = (value: string | number | Date) => dayFormat.format(new Date(value));

const atNoon = (key: string) => new Date(`${key}T12:00:00Z`);

export function shiftDay(key: string, days: number) {
  const date = atNoon(key);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Lundi de la semaine de ce jour. */
export const mondayOf = (key: string) => shiftDay(key, -((atNoon(key).getUTCDay() + 6) % 7));

export type Streak = { current: number; longest: number; activeToday: boolean };

/** La série en cours reste valable tant que l'étudiant a travaillé hier ou aujourd'hui. */
export function computeStreak(days: Iterable<string>, today: string): Streak {
  const active = new Set(days);
  let current = 0;
  let cursor = active.has(today) ? today : shiftDay(today, -1);
  while (active.has(cursor)) {
    current += 1;
    cursor = shiftDay(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of [...active].sort()) {
    run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return { current, longest, activeToday: active.has(today) };
}

const WEEK_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

export type WeekDay = { key: string; label: string; active: boolean; isToday: boolean; isFuture: boolean };

/** Les sept jours de la semaine en cours. */
export function currentWeek(days: Iterable<string>, today: string): WeekDay[] {
  const active = new Set(days);
  const monday = mondayOf(today);
  return WEEK_LABELS.map((label, index) => {
    const key = shiftDay(monday, index);
    return { key, label, active: active.has(key), isToday: key === today, isFuture: key > today };
  });
}

export type HeatCell = { key: string; count: number; level: 0 | 1 | 2 | 3 | 4; isFuture: boolean };

/** Calendrier d'activité : une colonne par semaine, la plus récente à droite. */
export function activityCalendar(counts: Map<string, number>, today: string, weeks = 18): HeatCell[][] {
  const lastMonday = mondayOf(today);
  return Array.from({ length: weeks }, (_, column) => {
    const monday = shiftDay(lastMonday, (column - weeks + 1) * 7);
    return Array.from({ length: 7 }, (__, row) => {
      const key = shiftDay(monday, row);
      const count = counts.get(key) ?? 0;
      const level = (count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4) as HeatCell["level"];
      return { key, count, level, isFuture: key > today };
    });
  });
}

/** Nombre d'événements par semaine, sur les dernières semaines. */
export function weeklySeries(dates: string[], today: string, weeks = 8) {
  const lastMonday = mondayOf(today);
  const totals = new Map<string, number>();
  for (const date of dates) {
    const monday = mondayOf(date);
    totals.set(monday, (totals.get(monday) ?? 0) + 1);
  }
  return Array.from({ length: weeks }, (_, index) => {
    const monday = shiftDay(lastMonday, (index - weeks + 1) * 7);
    const [, month, day] = monday.split("-");
    return { label: `${day}/${month}`, value: totals.get(monday) ?? 0 };
  });
}

export type LearningSnapshot = {
  totalLessons: number;
  completedLessons: number;
  totalModules: number;
  completedModules: number;
  seconds: number;
  exercises: number;
  attempts: { score: number; passed: boolean }[];
  hasCertificate: boolean;
  longestStreak: number;
};

export const XP_RULES = {
  lesson: 20,
  module: 50,
  exercise: 5,
  attempt: 10,
  passed: 30,
  certificate: 200,
};

export function computeXp(s: LearningSnapshot) {
  return (
    s.completedLessons * XP_RULES.lesson
    + s.completedModules * XP_RULES.module
    + s.exercises * XP_RULES.exercise
    + s.attempts.length * XP_RULES.attempt
    + s.attempts.filter((a) => a.passed).length * XP_RULES.passed
    + (s.hasCertificate ? XP_RULES.certificate : 0)
  );
}

export const LEVELS = [
  { title: "Premier algorithme", xp: 0 },
  { title: "Curieux", xp: 100 },
  { title: "Apprenti", xp: 250 },
  { title: "Explorateur", xp: 500 },
  { title: "Programmeur", xp: 900 },
  { title: "Expert", xp: 1400 },
  { title: "Maître des requêtes", xp: 2000 },
];

export type Level = {
  rank: number;
  title: string;
  xp: number;
  /** Progression vers le niveau suivant, de 0 à 100. */
  percent: number;
  nextTitle: string | null;
  toNext: number;
};

export function levelFor(xp: number): Level {
  const index = LEVELS.reduce((found, level, i) => (xp >= level.xp ? i : found), 0);
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  return {
    rank: index + 1,
    title: current.title,
    xp,
    percent: next ? Math.round((100 * (xp - current.xp)) / (next.xp - current.xp)) : 100,
    nextTitle: next?.title ?? null,
    toNext: next ? next.xp - xp : 0,
  };
}

export type BadgeIcon = "book" | "flag" | "flame" | "clock" | "target" | "star" | "pen" | "award" | "layers" | "rocket";
export type BadgeFamily = "Leçons" | "Modules" | "Régularité" | "Évaluations" | "Pratique";

export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  family: BadgeFamily;
  icon: BadgeIcon;
  target: (s: LearningSnapshot) => number;
  value: (s: LearningSnapshot) => number;
};

const bestScore = (s: LearningSnapshot) => s.attempts.reduce((best, a) => Math.max(best, a.score), 0);

export const BADGES: BadgeDefinition[] = [
  { id: "premier-pas", title: "Premier pas", description: "Terminer votre première leçon.", family: "Leçons", icon: "rocket", target: () => 1, value: (s) => s.completedLessons },
  { id: "bon-rythme", title: "Bon rythme", description: "Terminer 5 leçons.", family: "Leçons", icon: "book", target: () => 5, value: (s) => s.completedLessons },
  { id: "lecteur-assidu", title: "Lecteur assidu", description: "Terminer 20 leçons.", family: "Leçons", icon: "book", target: () => 20, value: (s) => s.completedLessons },
  { id: "tout-lu", title: "Tout lu", description: "Terminer toutes les leçons de la formation.", family: "Leçons", icon: "flag", target: (s) => Math.max(1, s.totalLessons), value: (s) => s.completedLessons },
  { id: "premier-module", title: "Premier module", description: "Terminer un module complet.", family: "Modules", icon: "layers", target: () => 1, value: (s) => s.completedModules },
  { id: "mi-parcours", title: "Mi-parcours", description: "Terminer la moitié des modules.", family: "Modules", icon: "layers", target: (s) => Math.max(1, Math.ceil(s.totalModules / 2)), value: (s) => s.completedModules },
  { id: "parcours-complet", title: "Parcours complet", description: "Terminer tous les modules.", family: "Modules", icon: "flag", target: (s) => Math.max(1, s.totalModules), value: (s) => s.completedModules },
  { id: "serie-3", title: "Trois jours de suite", description: "Travailler 3 jours d'affilée.", family: "Régularité", icon: "flame", target: () => 3, value: (s) => s.longestStreak },
  { id: "serie-7", title: "Une semaine complète", description: "Travailler 7 jours d'affilée.", family: "Régularité", icon: "flame", target: () => 7, value: (s) => s.longestStreak },
  { id: "une-heure", title: "Une heure d'étude", description: "Cumuler 1 heure d'apprentissage.", family: "Régularité", icon: "clock", target: () => 60, value: (s) => Math.floor(s.seconds / 60) },
  { id: "cinq-heures", title: "Cinq heures d'étude", description: "Cumuler 5 heures d'apprentissage.", family: "Régularité", icon: "clock", target: () => 300, value: (s) => Math.floor(s.seconds / 60) },
  { id: "premiere-evaluation", title: "Premier essai", description: "Passer votre première évaluation.", family: "Évaluations", icon: "target", target: () => 1, value: (s) => s.attempts.length },
  { id: "premiere-reussite", title: "Première réussite", description: "Réussir une évaluation.", family: "Évaluations", icon: "target", target: () => 1, value: (s) => s.attempts.filter((a) => a.passed).length },
  { id: "excellence", title: "Excellence", description: "Obtenir au moins 90 % à une évaluation.", family: "Évaluations", icon: "star", target: () => 90, value: bestScore },
  { id: "sans-faute", title: "Sans faute", description: "Obtenir 100 % à une évaluation.", family: "Évaluations", icon: "star", target: () => 100, value: bestScore },
  { id: "main-a-la-pate", title: "La main à la pâte", description: "Réaliser 10 exercices pratiques.", family: "Pratique", icon: "pen", target: () => 10, value: (s) => s.exercises },
  { id: "attestation", title: "Attestation obtenue", description: "Réussir l'examen final.", family: "Évaluations", icon: "award", target: () => 1, value: (s) => (s.hasCertificate ? 1 : 0) },
];

export type BadgeState = {
  id: string;
  title: string;
  description: string;
  family: BadgeFamily;
  icon: BadgeIcon;
  earned: boolean;
  value: number;
  target: number;
  percent: number;
};

export function badgesFor(snapshot: LearningSnapshot): BadgeState[] {
  return BADGES.map(({ target, value, ...badge }) => {
    const goal = target(snapshot);
    const reached = Math.min(goal, Math.max(0, value(snapshot)));
    return {
      ...badge,
      earned: reached >= goal,
      value: reached,
      target: goal,
      percent: Math.round((100 * reached) / goal),
    };
  });
}

/** Le succès non obtenu le plus proche : celui à viser ensuite. */
export const nextBadge = (badges: BadgeState[]) =>
  badges.filter((b) => !b.earned).sort((a, b) => b.percent - a.percent)[0] ?? null;

/** Salutation selon l'heure, dans le même fuseau que le reste du site. */
export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "numeric", hourCycle: "h23" }).format(now));
  if (hour >= 18 || hour < 5) return "Bonsoir";
  return "Bonjour";
}
