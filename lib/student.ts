import "server-only";
import { cache } from "react";
import {
  availability, flattenLessons, getOutline, getProgressMap, getScoredAttempts, moduleOfLesson, moduleProgress, resumeLesson,
} from "@/lib/course";
import { rows } from "@/lib/errors";
import {
  badgesFor, computeStreak, computeXp, currentWeek, dayKey, levelFor, nextBadge, type LearningSnapshot,
} from "@/lib/gamification";
import { plural } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ActivityType, Assessment } from "@/lib/types";

export type LearningEvent = { type: ActivityType; created_at: string };

/** Historique brut de l'étudiant : il alimente les séries, le calendrier et les points. */
export const getLearningEvents = cache(async (userId: string) => {
  const supabase = await createClient();
  return rows<LearningEvent>(
    await supabase
      .from("activities")
      .select("type, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(3000),
  );
});

export type StudentNotice = {
  id: string;
  title: string;
  text: string;
  href: string;
  tone: "flame" | "book" | "target" | "award" | "star" | "mail" | "megaphone";
};

type OpenAssessment = Pick<Assessment, "id" | "title" | "kind" | "pass_score" | "max_attempts" | "opens_at" | "closes_at">;

/**
 * Tableau de bord complet d'un étudiant, calculé une fois par requête pour la
 * barre latérale comme pour les pages.
 */
export const getStudentSummary = cache(async (userId: string, slug?: string) => {
  const supabase = await createClient();
  // Une seule vague de requêtes ; le tri par formation se fait ensuite, en mémoire.
  const [outline, progress, allAttempts, events, certificateRows, assessmentRows] = await Promise.all([
    getOutline(false, slug),
    getProgressMap(userId),
    getScoredAttempts(userId),
    getLearningEvents(userId),
    supabase.from("certificates").select("code, score, formation_id").eq("user_id", userId).is("revoked_at", null),
    supabase.from("assessments")
      .select("id, title, kind, pass_score, max_attempts, opens_at, closes_at, formation_id")
      .eq("is_published", true)
      .neq("kind", "lesson_check"),
  ]);
  if (!outline) return null;

  const certificate = rows<{ code: string; score: number; formation_id: string }>(certificateRows)
    .find((c) => c.formation_id === outline.id) ?? null;
  const assessments = rows<OpenAssessment & { formation_id: string }>(assessmentRows).filter((a) => a.formation_id === outline.id);

  const attempts = allAttempts.filter((a) => a.assessments.formation_id === outline.id);
  const lessons = flattenLessons(outline);
  const moduleStates = outline.modules.map((m) => ({ module: m, ...moduleProgress(m, progress) }));
  const completedLessons = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
  const completedModules = moduleStates.filter((m) => m.state === "done").length;
  const startedModules = moduleStates.filter((m) => m.state === "started").length;
  const seconds = [...progress.values()].reduce((sum, p) => sum + p.time_spent_seconds, 0);
  const percent = lessons.length ? Math.round((100 * completedLessons) / lessons.length) : 0;

  const days = [
    ...events.map((e) => dayKey(e.created_at)),
    ...[...progress.values()].map((p) => dayKey(p.last_viewed_at)),
  ];
  const today = dayKey(Date.now());
  const streak = computeStreak(days, today);

  const snapshot: LearningSnapshot = {
    totalLessons: lessons.length,
    completedLessons,
    totalModules: outline.modules.length,
    completedModules,
    seconds,
    exercises: events.filter((e) => e.type === "exercise.completed").length,
    attempts: attempts.map((a) => ({ score: Number(a.score ?? 0), passed: !!a.passed })),
    hasCertificate: !!certificate,
    longestStreak: streak.longest,
  };
  const xp = computeXp(snapshot);
  const level = levelFor(xp);
  const badges = badgesFor(snapshot);

  const passedIds = new Set(attempts.filter((a) => a.passed).map((a) => a.assessment_id));
  const openAssessments = assessments.filter((a) => availability(a) === "open" && !passedIds.has(a.id));
  const finalExam = assessments.find((a) => a.kind === "final_exam") ?? null;
  const resume = resumeLesson(outline, progress);
  const resumeModule = resume ? moduleOfLesson(outline, resume.id) : null;
  const upcomingBadge = nextBadge(badges);

  const notices: StudentNotice[] = [];
  if (streak.current > 0 && !streak.activeToday) {
    notices.push({
      id: `serie-${today}`,
      title: `Votre série de ${plural(streak.current, "jour")} vous attend`,
      text: "Une courte leçon aujourd'hui suffit à la garder.",
      href: resume ? `/apprendre/${resume.slug}` : "/etudiant/cours",
      tone: "flame",
    });
  }
  if (resume) {
    notices.push({
      id: `reprise-${resume.id}`,
      title: progress.has(resume.id) ? "Reprenez votre leçon" : "Votre prochaine leçon est prête",
      text: resume.title,
      href: `/apprendre/${resume.slug}`,
      tone: "book",
    });
  }
  if (openAssessments.length > 0) {
    notices.push({
      id: `evaluations-${openAssessments.length}`,
      title: plural(openAssessments.length, "évaluation disponible", "évaluations disponibles"),
      text: "Testez vos connaissances quand vous le souhaitez.",
      href: "/etudiant/evaluations",
      tone: "target",
    });
  }
  if (certificate) {
    notices.push({
      id: `attestation-${certificate.code}`,
      title: "Votre attestation est disponible",
      text: "Consultez-la et imprimez-la quand vous le souhaitez.",
      href: "/etudiant/attestation",
      tone: "award",
    });
  }
  if (upcomingBadge && upcomingBadge.percent >= 60) {
    notices.push({
      id: `succes-${upcomingBadge.id}`,
      title: `Presque : « ${upcomingBadge.title} »`,
      text: upcomingBadge.description,
      href: "/etudiant/succes",
      tone: "star",
    });
  }

  return {
    outline,
    progress,
    attempts,
    events,
    lessons,
    moduleStates,
    completedLessons,
    completedModules,
    startedModules,
    seconds,
    percent,
    streak,
    today,
    activeDays: days,
    week: currentWeek(days, today),
    snapshot,
    xp,
    level,
    badges,
    upcomingBadge,
    certificate,
    finalExam,
    openAssessments,
    resume,
    resumeModule,
    notices,
  };
});

export type StudentSummary = NonNullable<Awaited<ReturnType<typeof getStudentSummary>>>;
