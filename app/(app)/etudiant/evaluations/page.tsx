import { CalendarClock, CircleCheck, ClipboardList, Clock, Lock, Milestone, RotateCcw, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormationSwitcher } from "@/components/app/formation-switcher";
import { PageBanner } from "@/components/student/page-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { availability, getFormations, getOutline } from "@/lib/course";
import { rows } from "@/lib/errors";
import { formatDateTime, formatScore, KIND_LABELS, plural } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Assessment, Attempt } from "@/lib/types";

export const metadata: Metadata = { title: "Évaluations" };

function summary(attempts: Attempt[]) {
  const submitted = attempts.filter((t) => t.status === "submitted");
  return {
    submitted,
    best: submitted.reduce<number | null>((max, t) => Math.max(max ?? 0, Number(t.score ?? 0)), null),
    passed: submitted.some((t) => t.passed),
    inProgress: attempts.some((t) => t.status === "in_progress"),
  };
}

function Availability({ a }: { a: Assessment }) {
  const state = availability(a);
  if (state === "not_open") {
    return <span className="inline-flex items-center gap-1"><Lock aria-hidden className="h-3.5 w-3.5" /> Ouvre le {formatDateTime(a.opens_at)}</span>;
  }
  if (state === "closed") {
    return <span className="inline-flex items-center gap-1"><Lock aria-hidden className="h-3.5 w-3.5" /> Fermée depuis le {formatDateTime(a.closes_at)}</span>;
  }
  if (a.closes_at) {
    return <span className="inline-flex items-center gap-1"><CalendarClock aria-hidden className="h-3.5 w-3.5" /> Jusqu&apos;au {formatDateTime(a.closes_at)}</span>;
  }
  return null;
}

function AssessmentRow({ a, attempts }: { a: Assessment; attempts: Attempt[] }) {
  const { submitted, best, passed, inProgress } = summary(attempts);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-bold">{KIND_LABELS[a.kind]}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock aria-hidden className="h-3.5 w-3.5" /> {a.duration_minutes ? `${a.duration_minutes} min` : "Sans limite"}
          </span>
          <span className="inline-flex items-center gap-1">
            <RotateCcw aria-hidden className="h-3.5 w-3.5" />
            {a.max_attempts ? `${submitted.length} / ${a.max_attempts} tentatives` : `${submitted.length} tentative${submitted.length > 1 ? "s" : ""}`}
          </span>
          {best !== null && <span>Meilleure note : {formatScore(best)}</span>}
          <Availability a={a} />
        </p>
      </div>
      <div className="flex items-center gap-2">
        {passed && <Badge className="bg-success text-success-foreground hover:bg-success">Réussi</Badge>}
        <Button asChild variant={inProgress ? "default" : "outline"}>
          <Link href={`/evaluation/${a.id}`}>{inProgress ? "Reprendre" : "Ouvrir"}</Link>
        </Button>
      </div>
    </li>
  );
}

function TransversalCard({ a, attempts }: { a: Assessment; attempts: Attempt[] }) {
  const { submitted, best, passed } = summary(attempts);
  const final = a.kind === "final_exam";
  const Icon = final ? Trophy : Milestone;
  return (
    <section className={final ? "ink-texture rounded-3xl bg-ink p-6 text-ink-foreground shadow-lift" : "surface p-6"}>
      <p className="flex items-center gap-2 font-bold"><Icon aria-hidden className={final ? "h-5 w-5 text-highlight" : "h-5 w-5 text-primary"} /> {KIND_LABELS[a.kind]}</p>
      <p className={final ? "mt-2 text-ink-foreground/80" : "mt-2 text-muted-foreground"}>
        {a.question_count ? `${a.question_count} questions` : "Toutes les questions"}
        {a.duration_minutes ? `, ${a.duration_minutes} minutes` : ""}, {a.pass_score} % pour réussir.
        {a.max_attempts ? ` ${submitted.length} / ${a.max_attempts} tentatives utilisées.` : ""}
        {best !== null ? ` Meilleure note : ${formatScore(best)}.` : ""}
      </p>
      <p className={final ? "mt-1 text-sm text-ink-foreground/70" : "mt-1 text-sm text-muted-foreground"}><Availability a={a} /></p>
      <Button asChild className="mt-4" variant={final ? "warm" : "default"}>
        <Link href={passed && a.grants_certificate ? "/etudiant/attestation" : `/evaluation/${a.id}`}>
          {passed && a.grants_certificate ? "Voir mon attestation" : "Accéder à l'évaluation"}
        </Link>
      </Button>
    </section>
  );
}

export default async function EvaluationsPage(props: { searchParams: Promise<{ formation?: string }> }) {
  const { formation: slug } = await props.searchParams;
  const profile = await requireUser();
  const supabase = await createClient();
  const [formations, outline] = await Promise.all([getFormations(), getOutline(false, slug)]);
  if (!outline) return <p>La formation n&apos;est pas encore disponible.</p>;

  const [assessmentRows, attemptRows] = await Promise.all([
    supabase.from("assessments").select("*").eq("formation_id", outline.id).eq("is_published", true).neq("kind", "lesson_check").order("position"),
    supabase.from("attempts").select("*").eq("user_id", profile.id),
  ]);
  const assessments = rows<Assessment>(assessmentRows);
  const attempts = rows<Attempt>(attemptRows);
  const attemptsOf = (id: string) => attempts.filter((t) => t.assessment_id === id);
  const transversal = assessments.filter((a) => a.kind === "final_exam" || a.kind === "intermediate");

  return (
    <>
      <PageBanner
        eyebrow="Apprendre"
        title="Évaluations"
        description="Entraînez-vous avec les QCM, validez chaque module, puis passez l'examen final."
        photo="clavier-lumineux"
        position="30% 30%"
        stats={[
          { icon: ClipboardList, label: "proposées", value: plural(assessments.length, "évaluation") },
          { icon: CircleCheck, label: "réussies", value: assessments.filter((a) => attemptsOf(a.id).some((t) => t.passed)).length },
        ]}
      />
      <FormationSwitcher formations={formations} current={outline.slug} path="/etudiant/evaluations" />

      {transversal.length > 0 && (
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          {[...transversal].reverse().map((a) => <TransversalCard key={a.id} a={a} attempts={attemptsOf(a.id)} />)}
        </div>
      )}

      <div className="space-y-4">
        {outline.modules.map((m, i) => {
          const items = assessments.filter((a) => a.module_id === m.id);
          if (items.length === 0) return null;
          return (
            <section key={m.id} className="stagger surface px-5 pb-2 pt-4" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
              <h2 className="text-lg font-bold">Module {i + 1} : {m.title}</h2>
              <ul className="divide-y">
                {items.map((a) => <AssessmentRow key={a.id} a={a} attempts={attemptsOf(a.id)} />)}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
