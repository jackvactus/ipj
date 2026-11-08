import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/app/page-header";
import { ProgressionView } from "@/components/student/progression-view";
import { requireUser } from "@/lib/auth";
import { getStudentSummary } from "@/lib/student";

export const metadata: Metadata = { title: "Statistiques" };

export default async function ProgressionPage() {
  const profile = await requireUser();
  const summary = await getStudentSummary(profile.id);
  if (!summary) return <EmptyState icon={BookOpen} title="La formation n'est pas encore disponible" />;
  return <ProgressionView summary={summary} />;
}
