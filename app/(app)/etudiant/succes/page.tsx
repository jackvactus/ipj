import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/app/page-header";
import { AchievementsView } from "@/components/student/achievements-view";
import { requireUser } from "@/lib/auth";
import { getStudentSummary } from "@/lib/student";

export const metadata: Metadata = { title: "Succès" };

export default async function AchievementsPage() {
  const profile = await requireUser();
  const summary = await getStudentSummary(profile.id);
  if (!summary) return <EmptyState icon={BookOpen} title="La formation n'est pas encore disponible" />;
  return <AchievementsView summary={summary} />;
}
