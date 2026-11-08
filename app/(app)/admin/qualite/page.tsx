import { ArrowRight, BadgeCheck, BookOpen, CircleAlert, ClipboardList, FileQuestion, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader, StatCard } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth";
import { auditContent, type QualityAssessment, type QualityIssue, type QualityLesson, type QualityQuestion } from "@/lib/content-quality";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contrôle qualité" };

const KINDS: Record<QualityIssue["kind"], { label: string; icon: typeof BookOpen }> = {
  lecon: { label: "Leçon", icon: BookOpen },
  evaluation: { label: "Évaluation", icon: ClipboardList },
  question: { label: "Question", icon: FileQuestion },
};

const LIMIT = 120;

type LessonRow = Omit<QualityLesson, "exercises"> & { exercises: { count: number }[] };
type AssessmentRow = Omit<QualityAssessment, "questions"> & { questions: { count: number }[] };

export default async function QualityPage(props: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await props.searchParams;
  await requirePermission("content.manage");
  await requirePermission("assessments.manage");
  const supabase = await createClient();

  const [lessonRows, assessmentRows, questionRows] = await Promise.all([
    supabase.from("lessons").select("id, title, body, summary, objectives, recap, definitions, duration_minutes, is_published, exercises (count)"),
    supabase.from("assessments").select("id, title, question_count, is_published, questions (count)").neq("kind", "lesson_check"),
    supabase.from("questions").select("id, prompt, assessment_id, explanation, lesson_id, assessments!inner (kind)").neq("assessments.kind", "lesson_check"),
  ]);

  const issues = auditContent(
    rows<LessonRow>(lessonRows).map((l) => ({ ...l, exercises: l.exercises[0]?.count ?? 0 })),
    rows<AssessmentRow>(assessmentRows).map((a) => ({ ...a, questions: a.questions[0]?.count ?? 0 })),
    rows<QualityQuestion>(questionRows),
  );
  const blocking = issues.filter((i) => i.level === "bloquant").length;
  const kind = type === "lecon" || type === "evaluation" || type === "question" ? type : null;
  const shown = (kind ? issues.filter((i) => i.kind === kind) : issues).slice(0, LIMIT);

  const tabs: { key: string | null; label: string }[] = [
    { key: null, label: "Tout" },
    { key: "lecon", label: "Leçons" },
    { key: "evaluation", label: "Évaluations" },
    { key: "question", label: "Questions" },
  ];

  return (
    <>
      <PageHeader title="Contrôle qualité" description="Ce qu'il manque aux contenus, classé par urgence. Chaque ligne ouvre l'élément à corriger." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={TriangleAlert} label="À corriger d'urgence" value={blocking} />
        <StatCard icon={CircleAlert} label="À améliorer" value={issues.length - blocking} />
        <StatCard icon={BookOpen} label="Leçons contrôlées" value={rows<LessonRow>(lessonRows).length} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button key={tab.label} asChild size="sm" variant={kind === tab.key ? "default" : "outline"}>
            <Link prefetch={false} href={tab.key ? `/admin/qualite?type=${tab.key}` : "/admin/qualite"}>{tab.label}</Link>
          </Button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={BadgeCheck} title="Rien à signaler">Tous les contrôles sont passés.</EmptyState>
      ) : (
        <ul className="surface divide-y">
          {shown.map((issue) => {
            const Icon = KINDS[issue.kind].icon;
            return (
              <li key={issue.id}>
                <Link prefetch={false} href={issue.href} className="group flex items-center gap-3 p-4 transition-colors hover:bg-accent/40">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon aria-hidden className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{issue.title}</span>
                    <span className="block text-sm text-muted-foreground">{KINDS[issue.kind].label} · {issue.problem}</span>
                  </span>
                  {issue.level === "bloquant" && <Badge variant="destructive">Urgent</Badge>}
                  <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {issues.length > LIMIT && !kind && <p className="mt-3 text-sm text-muted-foreground">Les {LIMIT} premiers points sont affichés. Filtrez par type pour voir la suite.</p>}
    </>
  );
}
