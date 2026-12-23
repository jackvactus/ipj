import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import { FormationSwitcher } from "@/components/app/formation-switcher";
import { EmptyState } from "@/components/app/page-header";
import { OnlineCoursesPanel } from "@/components/online-courses";
import { StudentDashboardView } from "@/components/student/dashboard-view";
import { requireUser } from "@/lib/auth";
import { getActivities, getFormations } from "@/lib/course";
import { greeting } from "@/lib/gamification";
import { getStudentSummary } from "@/lib/student";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function StudentDashboard(props: { searchParams: Promise<{ formation?: string }> }) {
  const { formation: slug } = await props.searchParams;
  const profile = await requireUser();
  const [formations, summary, activities] = await Promise.all([
    getFormations(),
    getStudentSummary(profile.id, slug),
    getActivities(profile.id, 6),
  ]);
  if (!summary) {
    return (
      <>
        <EmptyState icon={BookOpen} title="La formation n'est pas encore disponible">Revenez bientôt : les cours sont en préparation.</EmptyState>
        <OnlineCoursesPanel className="mt-8" />
      </>
    );
  }

  return (
    <>
    <StudentDashboardView
      salutation={greeting()}
      firstName={profile.full_name.split(" ")[0]}
      summary={summary}
      activities={activities}
      switcher={<FormationSwitcher formations={formations} current={summary.outline.slug} path="/etudiant" />}
    />
    <OnlineCoursesPanel title="Cours en ligne de l'IPJ" className="mt-8" />
    </>
  );
}
