import type { StudentRow } from "@/lib/types";

const DAY = 86_400_000;

/** Seuils de vigilance : un étudiant y figure dès qu'un critère est rempli. */
export const THRESHOLDS = {
  inactiveDays: 14,
  neverStartedDays: 7,
  lowAverage: 50,
  repeatedFailures: 2,
};

export type AtRiskStudent = { student: StudentRow; reasons: string[] };

/** Raisons pour lesquelles un étudiant mérite une attention particulière. */
export function riskReasons(student: StudentRow, now = Date.now()): string[] {
  const reasons: string[] = [];
  const average = student.average_score === null ? null : Number(student.average_score);
  const finished = Number(student.progress) >= 100;

  if (student.last_activity === null) {
    const days = Math.floor((now - new Date(student.created_at).getTime()) / DAY);
    if (days >= THRESHOLDS.neverStartedDays) reasons.push(`N'a pas commencé depuis ${days} jours`);
  } else if (!finished) {
    const days = Math.floor((now - new Date(student.last_activity).getTime()) / DAY);
    if (days >= THRESHOLDS.inactiveDays) reasons.push(`Inactif depuis ${days} jours`);
  }

  if (average !== null && average < THRESHOLDS.lowAverage) {
    reasons.push(`Note moyenne de ${average.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`);
  }

  const failures = Number(student.failed_attempts ?? 0);
  if (failures >= THRESHOLDS.repeatedFailures && failures > Number(student.passed_attempts ?? 0)) {
    reasons.push(`${failures} évaluations non validées`);
  }
  return reasons;
}

/** Étudiants actifs en difficulté, les plus préoccupants d'abord. */
export function studentsAtRisk(students: StudentRow[], now = Date.now()): AtRiskStudent[] {
  return students
    .filter((s) => s.is_active && !s.certificate_code)
    .map((student) => ({ student, reasons: riskReasons(student, now) }))
    .filter((s) => s.reasons.length > 0)
    .sort((a, b) => b.reasons.length - a.reasons.length || Number(a.student.progress) - Number(b.student.progress));
}
