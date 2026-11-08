import { ArrowLeft, ExternalLink, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExerciseManager, LessonEditor } from "@/components/admin/lesson-editor";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth";
import { isUuid, rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Exercise, Lesson } from "@/lib/types";

export const metadata: Metadata = { title: "Modifier une leçon" };

export default async function EditLessonPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!isUuid(params.id)) notFound();
  await requirePermission("content.manage");
  const supabase = await createClient();
  const [{ data: row }, exerciseRows] = await Promise.all([
    supabase.from("lessons").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("exercises").select("*").eq("lesson_id", params.id).order("position"),
  ]);
  const lesson = row as Lesson | null;
  if (!lesson) notFound();
  const exercises = rows<Exercise>(exerciseRows);
  const solutions = rows<{ exercise_id: string; correction: string }>(
    await supabase.from("exercise_solutions").select("exercise_id, correction").in("exercise_id", exercises.map((e) => e.id)),
  );
  const corrections = Object.fromEntries(solutions.map((s) => [s.exercise_id, s.correction]));

  return (
    <>
      <Link href="/admin/contenus" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Modules et leçons
      </Link>
      <PageHeader
        title="Modifier la leçon"
        description={lesson.title}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/admin/contenus/lecon/${lesson.id}/historique`}><History aria-hidden className="mr-2 h-4 w-4" /> Historique</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/apprendre/${lesson.slug}`} target="_blank"><ExternalLink aria-hidden className="mr-2 h-4 w-4" /> Voir la leçon</Link>
            </Button>
          </div>
        }
      />
      <div className="space-y-6">
        <LessonEditor key={lesson.id} lesson={lesson} />
        <ExerciseManager lessonId={lesson.id} exercises={exercises} corrections={corrections} />
      </div>
    </>
  );
}
