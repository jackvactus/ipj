import { ArrowRight, Award, BookOpenCheck, CheckCircle2, CircleX, MinusCircle, PartyPopper, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DifficultyBadge } from "@/components/course/difficulty-badge";
import { Illustration } from "@/components/course/illustrations";
import { Button } from "@/components/ui/button";
import { homeFor, requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/errors";
import { formatDateTime, formatScore } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { AttemptReview } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Résultat" };

export default async function ResultPage(props: { params: Promise<{ attemptId: string }> }) {
  const params = await props.params;
  if (!isUuid(params.attemptId)) notFound();
  const profile = await requireUser();
  const { data, error } = await (await createClient()).rpc("get_attempt_review", { p_attempt: params.attemptId });
  if (error || !data) notFound();
  const review = data as AttemptReview;
  const own = review.user_id === profile.id;

  const correct = review.questions.filter((q) => q.is_correct).length;
  const wrong = review.questions.length - correct;
  const unanswered = review.questions.filter((q) => q.selected.length === 0).length;

  // Notions à revoir : les leçons liées aux questions manquées, les plus manquées d'abord.
  const missed = new Map<string, { slug: string; title: string; count: number }>();
  for (const q of review.questions) {
    if (q.is_correct || !q.lesson) continue;
    const entry = missed.get(q.lesson.slug) ?? { ...q.lesson, count: 0 };
    entry.count += 1;
    missed.set(q.lesson.slug, entry);
  }
  const toReview = [...missed.values()].sort((a, b) => b.count - a.count);

  return (
    <>
      <section className={cn("relative overflow-hidden rounded-3xl p-6 text-center shadow-lift sm:p-10", review.passed ? "ink-texture bg-ink text-ink-foreground" : "bg-card")}>
        {review.passed ? <PartyPopper aria-hidden className="mx-auto h-10 w-10 animate-wiggle text-highlight" /> : <RotateCcw aria-hidden className="mx-auto h-10 w-10 text-muted-foreground" />}
        <p className="mt-3 font-bold">{review.assessment.title}</p>
        <p className="mt-1 animate-scale-in font-display text-6xl font-extrabold">{formatScore(review.score)}</p>
        <p className="mt-2 text-lg font-bold">
          {review.passed ? "Félicitations, c'est réussi !" : `Pas encore : il faut ${review.assessment.pass_score} % pour valider.`}
        </p>
        <dl className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-2">
          {[
            { label: "Bonnes réponses", value: correct, tone: review.passed ? "text-highlight" : "text-success" },
            { label: "Mauvaises réponses", value: wrong - unanswered, tone: review.passed ? "" : "text-destructive" },
            { label: "Sans réponse", value: unanswered, tone: "" },
          ].map((item) => (
            <div key={item.label} className={cn("flex flex-col-reverse rounded-xl p-3", review.passed ? "bg-ink-foreground/10" : "bg-muted/70")}>
              <dt className="text-xs leading-tight sm:text-sm">{item.label}</dt>
              <dd className={cn("font-display text-2xl font-extrabold", item.tone)}>{item.value}</dd>
            </div>
          ))}
        </dl>
        <p className={cn("mt-3 text-sm", review.passed ? "text-ink-foreground/75" : "text-muted-foreground")}>{formatDateTime(review.submitted_at)}</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {own && review.certificate_code && review.assessment.grants_certificate && (
            <Button asChild variant="warm" size="lg">
              <Link href="/etudiant/attestation"><Award aria-hidden className="mr-2 h-4 w-4" /> Voir mon attestation</Link>
            </Button>
          )}
          {own && (
            <Button asChild variant={review.passed ? "outline-light" : "outline"} size="lg">
              <Link href={`/evaluation/${review.assessment.id}`}>Retour à l&apos;évaluation</Link>
            </Button>
          )}
          <Button asChild variant={review.passed ? "light" : "default"} size="lg">
            <Link href={own ? "/etudiant/evaluations" : homeFor(profile.role)}>
              {own ? "Toutes les évaluations" : "Retour"} <ArrowRight aria-hidden className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {toReview.length > 0 && (
        <section aria-labelledby="a-revoir" className="surface mt-6 p-5 sm:p-6">
          <h2 id="a-revoir" className="flex items-center gap-2 text-xl font-bold"><BookOpenCheck aria-hidden className="h-5 w-5 text-highlight" /> Notions à revoir</h2>
          <p className="mt-1 text-muted-foreground">Ces leçons correspondent aux questions manquées.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {toReview.map((lesson) => (
              <li key={lesson.slug}>
                <Link href={`/apprendre/${lesson.slug}`} className="flex items-center justify-between gap-3 rounded-xl border p-3 font-bold transition-colors hover:bg-accent">
                  <span className="min-w-0">{lesson.title}</span>
                  <span className="shrink-0 rounded-full bg-highlight/15 px-2 text-sm text-highlight">{lesson.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.corrections_visible && (
        <section aria-labelledby="correction" className="mt-8">
          <h2 id="correction" className="text-2xl font-bold">Correction détaillée</h2>
          <ol className="mt-4 space-y-4">
            {review.questions.map((q, i) => (
              <li key={q.id} className="surface p-5">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className={cn("inline-flex items-center gap-1.5", q.is_correct ? "text-success" : "text-destructive")}>
                    {q.is_correct ? <CheckCircle2 aria-hidden className="h-4 w-4" /> : <CircleX aria-hidden className="h-4 w-4" />}
                    Question {i + 1} · {q.is_correct ? "Bonne réponse" : q.selected.length ? "Réponse incorrecte" : "Sans réponse"}
                  </span>
                  <DifficultyBadge level={q.difficulty} />
                </p>
                <p className="mt-2 text-lg font-bold">{q.prompt}</p>
                {q.illustration && <Illustration name={q.illustration} />}
                <ul className="mt-3 space-y-1.5">
                  {q.options.map((o) => {
                    const chosen = q.selected.includes(o.id);
                    const Icon = o.is_correct ? CheckCircle2 : chosen ? CircleX : MinusCircle;
                    return (
                      <li
                        key={o.id}
                        className={cn(
                          "flex items-start gap-2 rounded-lg border px-3 py-2",
                          o.is_correct && "border-success/60 bg-success/10",
                          chosen && !o.is_correct && "border-destructive/60 bg-destructive/10",
                        )}
                      >
                        <Icon aria-hidden className={cn("mt-1 h-4 w-4 shrink-0", o.is_correct ? "text-success" : chosen ? "text-destructive" : "text-muted-foreground")} />
                        <span className="min-w-0 flex-1">
                          {o.label}
                          {chosen && <span className="ml-2 text-sm font-bold text-muted-foreground">(votre réponse)</span>}
                          <span className="sr-only">{o.is_correct ? " : bonne réponse" : ""}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && <p className="mt-3 rounded-lg bg-accent/60 p-3">{q.explanation}</p>}
                {!q.is_correct && q.lesson && (
                  <Link href={`/apprendre/${q.lesson.slug}`} className="mt-2 inline-block font-bold text-primary underline-offset-4 hover:underline">
                    Revoir la leçon : {q.lesson.title}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
