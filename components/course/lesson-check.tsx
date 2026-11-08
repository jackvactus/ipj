"use client";

import { CheckCircle2, CircleX, HelpCircle, Loader2, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { createClient } from "@/lib/supabase/client";
import type { AttemptPayload, AttemptQuestion, AttemptReview } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Questions de compréhension de fin de leçon. Elles passent par les mêmes
 * fonctions que les évaluations : les bonnes réponses ne quittent le serveur
 * qu'après validation. Elles ne comptent pas dans les résultats.
 */
export function LessonCheck({ assessmentId }: { assessmentId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AttemptQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = () => {
    setBusy(false);
    toast.error("Une erreur est survenue. Vérifiez votre connexion, puis réessayez.");
  };

  const start = async () => {
    setBusy(true);
    setReview(null);
    const { data: id, error } = await supabase.rpc("start_attempt", { p_assessment: assessmentId });
    if (error || !id) return fail();
    const { data, error: readError } = await supabase.rpc("get_attempt", { p_attempt: id });
    if (readError || !data) return fail();
    const attempt = data as AttemptPayload;
    setAttemptId(attempt.id);
    setQuestions(attempt.questions);
    setAnswers(Object.fromEntries(attempt.questions.map((q) => [q.id, q.selected])));
    setBusy(false);
  };

  const validate = async () => {
    if (!attemptId || !questions) return;
    setBusy(true);
    for (const q of questions) {
      const { error } = await supabase.rpc("save_answer", { p_attempt: attemptId, p_question: q.id, p_options: answers[q.id] ?? [] });
      if (error) return fail();
    }
    const { error } = await supabase.rpc("submit_attempt", { p_attempt: attemptId });
    if (error) return fail();
    const { data, error: reviewError } = await supabase.rpc("get_attempt_review", { p_attempt: attemptId });
    if (reviewError || !data) return fail();
    setReview(data as AttemptReview);
    setQuestions(null);
    setBusy(false);
  };

  const missing = questions?.some((q) => (answers[q.id] ?? []).length === 0) ?? true;

  return (
    <section aria-labelledby="comprehension" className="surface mt-10 overflow-hidden">
      <header className="flex items-center gap-3 border-b bg-accent/50 px-5 py-4 sm:px-6">
        <HelpCircle aria-hidden className="h-6 w-6 shrink-0 text-primary" />
        <div>
          <h2 id="comprehension" className="text-xl font-bold">Avez-vous bien compris ?</h2>
          <p className="text-sm text-muted-foreground">Quelques questions pour vérifier, sans enjeu : elles ne comptent pas dans vos résultats.</p>
        </div>
      </header>

      <div className="p-5 sm:p-6">
        {!questions && !review && (
          <Button onClick={() => void start()} disabled={busy}>
            {busy && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
            Commencer
          </Button>
        )}

        {questions && (
          <>
            <ol className="space-y-6">
              {questions.map((q, i) => {
                const selected = answers[q.id] ?? [];
                const set = (value: string[]) => setAnswers((previous) => ({ ...previous, [q.id]: value }));
                return (
                  <li key={q.id}>
                    <p className="font-bold">{i + 1}. {q.prompt}</p>
                    {q.type === "multiple" && <p className="text-sm text-muted-foreground">Plusieurs réponses possibles</p>}
                    {q.type === "multiple" ? (
                      <div className="mt-2 space-y-2">
                        {q.options.map((o) => {
                          const checked = selected.includes(o.id);
                          return (
                            <Label key={o.id} htmlFor={`c-${o.id}`} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-base font-normal leading-snug transition-colors hover:bg-accent", checked && "border-primary bg-accent")}>
                              <Checkbox id={`c-${o.id}`} checked={checked} onCheckedChange={(v) => set(v ? [...selected, o.id] : selected.filter((id) => id !== o.id))} />
                              {o.label}
                            </Label>
                          );
                        })}
                      </div>
                    ) : (
                      <RadioGroup value={selected[0] ?? ""} onValueChange={(v) => set([v])} className="mt-2 gap-2">
                        {q.options.map((o) => (
                          <Label key={o.id} htmlFor={`c-${o.id}`} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-base font-normal leading-snug transition-colors hover:bg-accent", selected[0] === o.id && "border-primary bg-accent")}>
                            <RadioGroupItem id={`c-${o.id}`} value={o.id} />
                            {o.label}
                          </Label>
                        ))}
                      </RadioGroup>
                    )}
                  </li>
                );
              })}
            </ol>
            <Button className="mt-5" onClick={() => void validate()} disabled={busy || missing}>
              {busy && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
              Vérifier mes réponses
            </Button>
          </>
        )}

        {review && (
          <>
            <p aria-live="polite" className={cn("text-lg font-bold", review.passed ? "text-success" : "text-foreground")}>
              {review.questions.filter((q) => q.is_correct).length} bonne(s) réponse(s) sur {review.questions.length}
              {review.passed ? " : bravo !" : ". Relisez la leçon et réessayez quand vous voulez."}
            </p>
            <ol className="mt-4 space-y-4">
              {review.questions.map((q) => (
                <li key={q.id} className={cn("rounded-xl border-l-4 p-4", q.is_correct ? "border-success bg-success/10" : "border-destructive bg-destructive/10")}>
                  <p className="flex items-start gap-2 font-bold">
                    {q.is_correct ? <CheckCircle2 aria-hidden className="mt-1 h-4 w-4 shrink-0 text-success" /> : <CircleX aria-hidden className="mt-1 h-4 w-4 shrink-0 text-destructive" />}
                    {q.prompt}
                  </p>
                  <p className="mt-1">Réponse : <strong>{q.options.filter((o) => o.is_correct).map((o) => o.label).join(", ")}</strong></p>
                  {q.explanation && <p className="mt-1 text-muted-foreground">{q.explanation}</p>}
                </li>
              ))}
            </ol>
            <Button variant="outline" className="mt-4" onClick={() => void start()} disabled={busy}>
              {busy ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw aria-hidden className="mr-2 h-4 w-4" />}
              Recommencer
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
