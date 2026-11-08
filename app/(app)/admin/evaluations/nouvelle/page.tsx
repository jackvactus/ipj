import type { Metadata } from "next";
import { AssessmentForm } from "@/components/admin/assessment-editor";
import { PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { getOutline } from "@/lib/course";

export const metadata: Metadata = { title: "Nouvelle évaluation" };

export default async function NewAssessmentPage() {
  await requirePermission("assessments.manage");
  const outline = await getOutline(true);
  if (!outline) return <p>Créez d&apos;abord une formation.</p>;
  return (
    <>
      <PageHeader title="Nouvelle évaluation" description="Vous ajouterez les questions à l'étape suivante." />
      <AssessmentForm formationId={outline.id} modules={outline.modules.map((m) => ({ id: m.id, title: m.title }))} />
    </>
  );
}
