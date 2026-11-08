"use client";

import { CheckCircle2, Hand, Lightbulb, Loader2, Target } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DifficultyBadge } from "@/components/course/difficulty-badge";
import { Markdown } from "@/components/course/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { completeExercise } from "@/lib/actions/learning";
import { EXERCISE_KIND_LABELS } from "@/lib/format";
import type { Exercise } from "@/lib/types";

export function ExerciseCard({
  exercise, number, initialCorrection,
}: { exercise: Exercise; number: number; initialCorrection: string | null }) {
  const [correction, setCorrection] = useState(initialCorrection);
  const [pending, start] = useTransition();

  const reveal = () =>
    start(async () => {
      try {
        const result = await completeExercise(exercise.id);
        setCorrection(result.correction);
      } catch {
        toast.error("La correction n'a pas pu être chargée. Vérifiez votre connexion.");
      }
    });

  return (
    <article className="surface p-5 sm:p-6">
      <h3 className="text-lg font-bold">Exercice {number} : {exercise.title}</h3>
      <p className="mt-2 flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1">
          {exercise.kind === "manipulation" ? <Hand aria-hidden className="h-3 w-3" /> : <Lightbulb aria-hidden className="h-3 w-3" />}
          {EXERCISE_KIND_LABELS[exercise.kind]}
        </Badge>
        <DifficultyBadge level={exercise.difficulty} />
      </p>
      {exercise.objective && (
        <p className="mt-3 flex items-start gap-2 text-[0.95rem] text-muted-foreground">
          <Target aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" /> <span><strong className="text-foreground">Objectif :</strong> {exercise.objective}</span>
        </p>
      )}
      <Markdown source={exercise.instructions} className="mt-3" />
      {correction ? (
        <div className="mt-5 animate-fade-in rounded-xl border-l-4 border-success bg-success/10 p-4">
          <p className="mb-2 flex items-center gap-2 font-bold text-success">
            <CheckCircle2 aria-hidden className="h-4 w-4" /> Correction
          </p>
          <Markdown source={correction} />
        </div>
      ) : (
        <Button variant="outline" className="mt-5" onClick={reveal} disabled={pending}>
          {pending && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
          J&apos;ai fait l&apos;exercice, voir la correction
        </Button>
      )}
    </article>
  );
}
