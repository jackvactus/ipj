import { ArrowLeft, Award, CalendarClock, Clock, HelpCircle, Lock, RotateCcw, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { startAttempt } from "@/lib/actions/learning";
import { hasPermission, requireUser } from "@/lib/auth";
import { availability } from "@/lib/course";
import { isUuid, rows } from "@/lib/errors";
import { formatDateTime, formatScore, KIND_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Assessment, Attempt } from "@/lib/types";

export const metadata: Metadata = { title: "Évaluation" };

const ERRORS: Record<string, string> = {
  tentatives: "Vous avez utilisé toutes vos tentatives pour cette évaluation.",
  "pas-ouverte": "Cette évaluation n'est pas encore ouverte.",
  fermee: "Cette évaluation est fermée.",
  demarrage: "L'évaluation n'a pas pu démarrer. Veuillez réessayer.",
};

export default async function AssessmentPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  if (!isUuid(params.id)) notFound();
  const profile = await requireUser();
  const supabase = await createClient();
  const [{ data: row }, attemptRows, { data: grant }] = await Promise.all([
    supabase.from("assessments").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("attempts").select("*").eq("assessment_id", params.id).eq("user_id", profile.id).order("started_at", { ascending: false }),
    supabase.from("attempt_grants").select("extra").eq("assessment_id", params.id).eq("user_id", profile.id).maybeSingle(),
  ]);
  const assessment = row as Assessment | null;
  if (!assessment) notFound();

  const attempts = rows<Attempt>(attemptRows);
  const submitted = attempts.filter((a) => a.status === "submitted");
  const inProgress = attempts.find((a) => a.status === "in_progress");
  // Les tentatives accordées par l'équipe s'ajoutent à la limite de l'évaluation.
  const allowed = assessment.max_attempts === null ? null : assessment.max_attempts + (grant?.extra ?? 0);
  const exhausted = allowed !== null && submitted.length >= allowed && !inProgress;
  const remaining = allowed === null ? null : Math.max(0, allowed - submitted.length);
  const manager = hasPermission(profile, "assessments.manage");
  const state = manager ? "open" : availability(assessment);

  return (
    <>
      <Link href="/etudiant/evaluations" className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Toutes les évaluations
      </Link>

      <div className="surface mt-4 p-6 sm:p-8">
        <p className="flex flex-wrap gap-2">
          <Badge variant="secondary">{KIND_LABELS[assessment.kind]}</Badge>
          {assessment.grants_certificate && <Badge className="gap-1 bg-highlight text-highlight-foreground hover:bg-highlight"><Award aria-hidden className="h-3 w-3" /> Donne droit à l&apos;attestation</Badge>}
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">{assessment.title}</h1>
        {assessment.description && <p className="mt-2 text-muted-foreground">{assessment.description}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { icon: HelpCircle, label: "Questions", value: assessment.question_count ?? "Toutes" },
            { icon: Clock, label: "Durée", value: assessment.duration_minutes ? `${assessment.duration_minutes} min` : "Libre" },
            { icon: Target, label: "Note requise", value: `${assessment.pass_score} %` },
            { icon: RotateCcw, label: "Tentatives restantes", value: remaining ?? "Illimitées" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-muted/60 p-3">
              <dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><item.icon aria-hidden className="h-4 w-4" /> {item.label}</dt>
              <dd className="font-display text-xl font-bold">{item.value}</dd>
            </div>
          ))}
        </dl>

        {(assessment.opens_at || assessment.closes_at) && (
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <CalendarClock aria-hidden className="h-4 w-4" />
            {assessment.opens_at && <span>Ouverture : {formatDateTime(assessment.opens_at)}</span>}
            {assessment.closes_at && <span>Fermeture : {formatDateTime(assessment.closes_at)}</span>}
          </p>
        )}

        {assessment.instructions && <p className="mt-6 rounded-xl bg-accent/60 p-4">{assessment.instructions}</p>}

        {searchParams.erreur && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{ERRORS[searchParams.erreur] ?? ERRORS.demarrage}</AlertDescription>
          </Alert>
        )}

        {exhausted ? (
          <p className="mt-6 font-bold text-muted-foreground">Vous avez utilisé toutes vos tentatives.</p>
        ) : state === "not_open" && !inProgress ? (
          <p className="mt-6 flex items-center gap-2 font-bold text-muted-foreground"><Lock aria-hidden className="h-4 w-4" /> Cette évaluation ouvrira le {formatDateTime(assessment.opens_at)}.</p>
        ) : state === "closed" && !inProgress ? (
          <p className="mt-6 flex items-center gap-2 font-bold text-muted-foreground"><Lock aria-hidden className="h-4 w-4" /> Cette évaluation est fermée depuis le {formatDateTime(assessment.closes_at)}.</p>
        ) : (
          <form action={startAttempt.bind(null, assessment.id)} className="mt-6">
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              {inProgress ? "Reprendre ma tentative" : submitted.length ? "Recommencer" : "Commencer"}
            </Button>
          </form>
        )}
      </div>

      {submitted.length > 0 && (
        <section className="surface mt-6 p-5 sm:p-6">
          <h2 className="text-xl font-bold">Vos tentatives</h2>
          <ul className="mt-2 divide-y">
            {submitted.map((a) => (
              <li key={a.id}>
                <Link href={`/evaluation/resultat/${a.id}`} className="flex items-center justify-between gap-3 py-3 hover:underline">
                  <span>{formatDateTime(a.submitted_at)}</span>
                  <span className={a.passed ? "font-bold text-success" : "font-bold text-destructive"}>{formatScore(a.score)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
