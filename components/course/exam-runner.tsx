"use client";

import { ArrowLeft, ArrowRight, Check, CloudOff, Loader2, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Illustration } from "@/components/course/illustrations";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { createClient } from "@/lib/supabase/client";
import type { AttemptPayload } from "@/lib/types";
import { cn } from "@/lib/utils";

const format = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

export function ExamRunner({ attempt }: { attempt: AttemptPayload }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { questions, assessment } = attempt;

  const [answers, setAnswers] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, q.selected])),
  );
  const [current, setCurrent] = useState(() => {
    const firstEmpty = questions.findIndex((q) => q.selected.length === 0);
    return firstEmpty === -1 ? 0 : firstEmpty;
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  // Les sauvegardes passent par une file : la dernière réponse arrive en dernier.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const resultUrl = `/evaluation/resultat/${attempt.id}`;

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    await queue.current;
    const { error } = await supabase.rpc("submit_attempt", { p_attempt: attempt.id });
    if (error) {
      submittedRef.current = false;
      setSubmitting(false);
      toast.error("L'envoi a échoué. Vérifiez votre connexion, puis réessayez.");
      return;
    }
    router.replace(resultUrl);
    router.refresh();
  }, [attempt.id, resultUrl, router, supabase]);

  const save = (questionId: string, selected: string[]) => {
    queue.current = queue.current.then(async () => {
      const { error } = await supabase.rpc("save_answer", {
        p_attempt: attempt.id,
        p_question: questionId,
        p_options: selected,
      });
      if (!error) {
        setSaveFailed(false);
        return;
      }
      if (error.hint === "EXPIRED" || error.hint === "SUBMITTED") {
        void submit();
        return;
      }
      setSaveFailed(true);
    });
  };

  const choose = (questionId: string, selected: string[]) => {
    setAnswers((previous) => ({ ...previous, [questionId]: selected }));
    save(questionId, selected);
  };

  // Chronomètre calé sur l'heure du serveur.
  const deadline = useMemo(() => {
    if (!attempt.expires_at) return null;
    const offset = new Date(attempt.server_now).getTime() - Date.now();
    return new Date(attempt.expires_at).getTime() - offset;
  }, [attempt.expires_at, attempt.server_now]);
  const [remaining, setRemaining] = useState(() => (deadline ? deadline - Date.now() : null));
  const [timeAlert, setTimeAlert] = useState("");
  const warned = useRef({ five: false, one: false });

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const left = deadline - Date.now();
      setRemaining(left);
      // Deux avertissements, annoncés aussi aux lecteurs d'écran.
      if (left > 0 && left <= 60_000 && !warned.current.one) {
        warned.current = { five: true, one: true };
        setTimeAlert("Il reste moins d'une minute : pensez à valider vos réponses.");
        toast.warning("Il reste moins d'une minute : pensez à valider vos réponses.");
      } else if (left > 60_000 && left <= 300_000 && !warned.current.five) {
        warned.current.five = true;
        setTimeAlert("Il reste moins de 5 minutes.");
        toast.warning("Il reste moins de 5 minutes.");
      }
      if (left <= 0) {
        clearInterval(timer);
        toast.info("Le temps est écoulé : vos réponses sont envoyées.");
        void submit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, submit]);

  const question = questions[current];
  const selected = answers[question.id] ?? [];
  const answered = questions.filter((q) => (answers[q.id] ?? []).length > 0).length;
  const unanswered = questions.length - answered;
  const urgent = remaining !== null && remaining < 60_000;
  const soon = remaining !== null && remaining < 300_000;

  return (
    <>
      <p role="alert" className="sr-only">{timeAlert}</p>
      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-bold">{assessment.title}</p>
          {remaining !== null && (
            <p
              role="timer"
              aria-label="Temps restant"
              className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1 font-bold tabular-nums", urgent ? "animate-pulse bg-destructive text-destructive-foreground" : soon ? "bg-warning text-warning-foreground" : "bg-accent text-accent-foreground")}
            >
              <Timer aria-hidden className="h-4 w-4" /> {format(remaining)}
            </p>
          )}
        </div>
        <Progress value={(100 * answered) / questions.length} aria-label={`${answered} réponses sur ${questions.length}`} className="mt-2 h-1.5" />
      </div>

      <section key={question.id} aria-live="polite" className="surface mt-6 animate-fade-in p-5 sm:p-8">
        <p className="text-sm font-bold text-primary">
          Question {current + 1} sur {questions.length}
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-snug">{question.prompt}</h1>
        {question.type === "multiple" && <p className="mt-1 text-sm font-bold text-muted-foreground">Plusieurs réponses possibles</p>}
        {question.illustration && <Illustration name={question.illustration} />}

        <div className="mt-5">
          {question.type === "multiple" ? (
            <div className="space-y-2">
              {question.options.map((o) => {
                const checked = selected.includes(o.id);
                return (
                  <Label key={o.id} htmlFor={o.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-base font-normal leading-snug transition-colors hover:bg-accent", checked && "border-primary bg-accent")}>
                    <Checkbox
                      id={o.id}
                      checked={checked}
                      onCheckedChange={(value) =>
                        choose(question.id, value ? [...selected, o.id] : selected.filter((id) => id !== o.id))
                      }
                    />
                    {o.label}
                  </Label>
                );
              })}
            </div>
          ) : (
            <RadioGroup value={selected[0] ?? ""} onValueChange={(value) => choose(question.id, [value])} className="gap-2">
              {question.options.map((o) => (
                <Label key={o.id} htmlFor={o.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-base font-normal leading-snug transition-colors hover:bg-accent", selected[0] === o.id && "border-primary bg-accent")}>
                  <RadioGroupItem id={o.id} value={o.id} />
                  {o.label}
                </Label>
              ))}
            </RadioGroup>
          )}
        </div>

        {saveFailed && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm font-bold text-destructive">
            <CloudOff aria-hidden className="h-4 w-4" /> Réponse non enregistrée. Vérifiez votre connexion, puis modifiez votre choix.
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="outline" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
            <ArrowLeft aria-hidden className="mr-2 h-4 w-4" /> Précédente
          </Button>
          {current < questions.length - 1 && (
            <Button onClick={() => setCurrent(current + 1)}>
              Suivante <ArrowRight aria-hidden className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </section>

      <nav aria-label="Accès direct aux questions" className="surface mt-5 p-4">
        <ol className="flex flex-wrap gap-1.5">
          {questions.map((q, i) => {
            const done = (answers[q.id] ?? []).length > 0;
            return (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`Question ${i + 1}, ${done ? "répondue" : "sans réponse"}`}
                  aria-current={i === current ? "true" : undefined}
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-lg border text-sm font-bold",
                    done && "border-primary bg-accent text-accent-foreground",
                    i === current && "ring-2 ring-ring ring-offset-2 ring-offset-card",
                  )}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {answered} / {questions.length} réponses, enregistrées automatiquement.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="lg" disabled={submitting}>
              {submitting ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Check aria-hidden className="mr-2 h-4 w-4" />}
              Terminer et valider
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Valider vos réponses ?</AlertDialogTitle>
              <AlertDialogDescription>
                {unanswered > 0
                  ? `Il reste ${unanswered} question${unanswered > 1 ? "s" : ""} sans réponse : ${unanswered > 1 ? "elles compteront" : "elle comptera"} comme fausse${unanswered > 1 ? "s" : ""}.`
                  : "Vous avez répondu à toutes les questions."}{" "}
                Vous ne pourrez plus modifier vos réponses.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continuer</AlertDialogCancel>
              <AlertDialogAction onClick={() => void submit()}>Valider</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
}
