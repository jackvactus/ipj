"use client";

import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeLesson } from "@/lib/actions/learning";

/** Une leçon n'est terminée que sur décision de l'étudiant, jamais à la seule ouverture. */
export function LessonFooter({
  lessonId, completed, previousHref, nextHref, nextLabel,
}: { lessonId: string; completed: boolean; previousHref: string | null; nextHref: string; nextLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const finish = () =>
    start(async () => {
      try {
        await completeLesson(lessonId);
        toast.success("Leçon terminée. Bravo !");
        router.refresh();
      } catch {
        toast.error("La progression n'a pas pu être enregistrée. Vérifiez votre connexion.");
      }
    });

  return (
    <nav aria-label="Navigation entre les leçons" className="mt-10 grid gap-3 border-t pt-6 sm:grid-cols-3">
      {previousHref ? (
        <Button asChild variant="outline" size="lg" className="px-3">
          <Link href={previousHref}><ArrowLeft aria-hidden className="mr-2 h-4 w-4" /> Leçon précédente</Link>
        </Button>
      ) : (
        <span className="hidden sm:block" />
      )}
      {completed ? (
        <p className="flex h-12 items-center justify-center gap-2 rounded-xl bg-success/10 font-bold text-success">
          <CheckCircle2 aria-hidden className="h-5 w-5" /> Leçon terminée
        </p>
      ) : (
        <Button size="lg" variant="warm" className="px-2 text-[0.95rem]" onClick={finish} disabled={pending}>
          {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 shrink-0 animate-spin" /> : <Check aria-hidden className="mr-2 h-5 w-5 shrink-0" />}
          Marquer comme terminée
        </Button>
      )}
      <Button asChild size="lg" variant={completed ? "default" : "outline"} className="px-3">
        <Link href={nextHref}>{nextLabel} <ArrowRight aria-hidden className="ml-2 h-4 w-4" /></Link>
      </Button>
    </nav>
  );
}
