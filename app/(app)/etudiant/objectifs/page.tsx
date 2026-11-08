import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/app/page-header";
import { GoalsPlanner } from "@/components/student/goals-planner";
import { PageBanner } from "@/components/student/page-banner";
import { requireUser } from "@/lib/auth";
import { dayKey, mondayOf } from "@/lib/gamification";
import { getStudentSummary } from "@/lib/student";

export const metadata: Metadata = { title: "Objectifs" };

export default async function GoalsPage() {
  const profile = await requireUser();
  const summary = await getStudentSummary(profile.id);
  if (!summary) return <EmptyState icon={BookOpen} title="La formation n'est pas encore disponible" />;

  const monday = mondayOf(summary.today);
  const lessonsThisWeek = summary.events.filter((e) => e.type === "lesson.completed" && dayKey(e.created_at) >= monday).length;
  const remaining = summary.lessons.filter((l) => summary.progress.get(l.id)?.status !== "completed");

  return (
    <>
      <PageBanner
        eyebrow="Mes outils"
        title="Mes objectifs"
        description="Un petit rendez-vous régulier vaut mieux qu'une longue séance. Fixez votre rythme."
        photo="coin-etude"
        position="50% 6%"
      />
      <GoalsPlanner
        userId={profile.id}
        today={summary.today}
        week={summary.week}
        lessonsThisWeek={lessonsThisWeek}
        remainingLessons={remaining.length}
        remainingMinutes={remaining.reduce((sum, l) => sum + l.duration_minutes, 0)}
      />
    </>
  );
}
