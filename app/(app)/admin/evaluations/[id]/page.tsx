import { ArrowLeft, BarChart3 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AssessmentForm, QuestionManager, type EditableQuestion } from "@/components/admin/assessment-editor";
import { DeleteAssessment } from "@/components/admin/delete-assessment";
import { DuplicateAssessment, QuestionImport } from "@/components/admin/assessment-tools";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth";
import { getOutline, moduleLessons } from "@/lib/course";
import { isUuid, rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Assessment } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier une évaluation" };

type Row = EditableQuestion & { position: number; question_options: (EditableQuestion["options"][number] & { position: number })[] };

export default async function EditAssessmentPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!isUuid(params.id)) notFound();
  await requirePermission("assessments.manage");
  const supabase = await createClient();
  const [{ data: row }, questionRows, linkRows] = await Promise.all([
    supabase.from("assessments").select("*, formations (slug)").eq("id", params.id).maybeSingle(),
    supabase
      .from("questions")
      .select("id, type, prompt, explanation, illustration, points, difficulty, module_id, lesson_id, position, question_options (id, label, is_correct, position)")
      .eq("assessment_id", params.id)
      .order("position"),
    supabase.from("assessment_modules").select("module_id").eq("assessment_id", params.id),
  ]);
  const assessment = row as (Assessment & { formations: { slug: string } }) | null;
  if (!assessment) notFound();

  const outline = await getOutline(true, assessment.formations.slug);
  const modules = (outline?.modules ?? []).map((m) => ({ id: m.id, title: m.title }));
  const lessons = (outline?.modules ?? []).flatMap((m) => moduleLessons(m).map((l) => ({ id: l.id, title: l.title, module_id: m.id })));

  const questions: EditableQuestion[] = rows<Row>(questionRows).map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    explanation: q.explanation,
    illustration: q.illustration,
    points: Number(q.points),
    difficulty: q.difficulty,
    module_id: q.module_id,
    lesson_id: q.lesson_id,
    options: [...q.question_options]
      .sort((a, b) => a.position - b.position)
      .map(({ id, label, is_correct }) => ({ id, label, is_correct })),
  }));

  return (
    <>
      <Link href="/admin/evaluations" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Toutes les évaluations
      </Link>
      <PageHeader
        title="Modifier l'évaluation"
        description={assessment.title}
        actions={
          <div className="flex flex-wrap gap-2">
            {assessment.kind !== "lesson_check" && (
              <Button asChild variant="outline"><Link href={`/enseignant/resultats?evaluation=${assessment.id}`}><BarChart3 aria-hidden className="mr-2 h-4 w-4" /> Résultats</Link></Button>
            )}
            <DuplicateAssessment id={assessment.id} />
            <QuestionImport assessmentId={assessment.id} />
            <DeleteAssessment id={assessment.id} title={assessment.title} />
          </div>
        }
      />
      <div className="space-y-6">
        <AssessmentForm
          key={assessment.id}
          assessment={assessment}
          formationId={assessment.formation_id}
          modules={modules}
          selectedModules={rows<{ module_id: string }>(linkRows).map((l) => l.module_id)}
        />
        <QuestionManager assessmentId={assessment.id} questions={questions} modules={modules} lessons={lessons} defaultModule={assessment.module_id} />
      </div>
    </>
  );
}
