import { studentsAtRisk } from "@/lib/insights";
import type { Role, StudentRow } from "@/lib/types";

export type AudienceKey = "students" | "teachers" | "everyone" | "not_started" | "inactive" | "at_risk" | "certified";

export const AUDIENCES: Record<AudienceKey, { label: string; hint: string }> = {
  students: { label: "Tous les étudiants", hint: "Chaque étudiant dont le compte est actif." },
  teachers: { label: "Tous les enseignants", hint: "L'équipe pédagogique." },
  everyone: { label: "Tout le monde", hint: "Étudiants, enseignants et administrateurs." },
  not_started: { label: "Étudiants qui n'ont pas commencé", hint: "Inscrits, mais sans aucune leçon ouverte." },
  inactive: { label: "Étudiants inactifs depuis 14 jours", hint: "Pour les encourager à reprendre." },
  at_risk: { label: "Étudiants en difficulté", hint: "Selon les critères du suivi : inactivité, notes faibles ou échecs répétés." },
  certified: { label: "Étudiants diplômés", hint: "Ceux qui ont obtenu leur attestation." },
};

export type Person = { id: string; email: string; full_name: string; role: Role; is_active: boolean; email_optout: boolean };

const DAY = 86_400_000;
const INACTIVE_DAYS = 14;

/** Choisit les destinataires. Un compte désactivé ou désabonné n'est jamais retenu. */
export function pickAudience(key: AudienceKey, people: Person[], students: StudentRow[], now = Date.now()) {
  const reachable = people.filter((p) => p.is_active && !p.email_optout);
  const among = (ids: string[]) => {
    const wanted = new Set(ids);
    return reachable.filter((p) => wanted.has(p.id));
  };

  switch (key) {
    case "students":
      return reachable.filter((p) => p.role === "student");
    case "teachers":
      return reachable.filter((p) => p.role === "teacher");
    case "everyone":
      return reachable;
    case "not_started":
      return among(students.filter((s) => !s.last_activity).map((s) => s.id));
    case "inactive":
      return among(
        students
          .filter((s) => s.last_activity && s.progress < 100 && now - new Date(s.last_activity).getTime() >= INACTIVE_DAYS * DAY)
          .map((s) => s.id),
      );
    case "at_risk":
      return among(studentsAtRisk(students, now).map((r) => r.student.id));
    case "certified":
      return among(students.filter((s) => s.certificate_code).map((s) => s.id));
  }
}
