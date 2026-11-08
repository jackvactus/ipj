import { CheckCircle2, ClipboardList, Medal, Target, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, StatCard } from "@/components/app/page-header";
import { Counter } from "@/components/motion";
import { PageBanner } from "@/components/student/page-banner";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { getScoredAttempts } from "@/lib/course";
import { formatDateTime, formatScore, KIND_LABELS } from "@/lib/format";

export const metadata: Metadata = { title: "Mes résultats" };

export default async function ResultsPage() {
  const profile = await requireUser();
  const attempts = await getScoredAttempts(profile.id);
  const scores = attempts.map((a) => Number(a.score ?? 0));
  const average = scores.length ? scores.reduce((sum, s) => sum + s, 0) / scores.length : null;
  const best = scores.length ? Math.max(...scores) : null;
  const passed = attempts.filter((a) => a.passed).length;

  return (
    <>
      <PageBanner
        eyebrow="Ma progression"
        title="Mes résultats"
        description="L'historique complet de vos tentatives et leurs corrections."
        photo="vagues-numeriques"
        position="50% 30%"
      />
      {attempts.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Aucun résultat pour le moment">
          Passez un <Link href="/etudiant/evaluations" className="text-primary underline">QCM d&apos;entraînement</Link> pour commencer.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard className="stagger" icon={Target} label="Évaluations passées" value={<Counter value={attempts.length} />} />
            <StatCard className="stagger [--i:1]" icon={CheckCircle2} label="Réussies" value={<Counter value={passed} />} hint={`${attempts.length - passed} non validée${attempts.length - passed > 1 ? "s" : ""}`} />
            <StatCard className="stagger [--i:2]" icon={TrendingUp} label="Note moyenne" value={formatScore(average)} />
            <StatCard className="stagger [--i:3]" icon={Medal} label="Meilleure note" value={formatScore(best)} />
          </div>
          <ul className="surface divide-y overflow-hidden">
            {attempts.map((a) => (
              <li key={a.id}>
                <Link href={`/evaluation/resultat/${a.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4 transition-colors hover:bg-accent/50 sm:px-5">
                  <span className="min-w-0 flex-1 basis-64">
                    <span className="block font-bold">{a.assessments.title}</span>
                    <span className="block text-sm text-muted-foreground">{KIND_LABELS[a.assessments.kind]} · {formatDateTime(a.submitted_at)}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold">{formatScore(a.score)}</span>
                    {a.passed ? (
                      <Badge className="bg-success text-success-foreground hover:bg-success">Réussi</Badge>
                    ) : (
                      <Badge variant="secondary">Non validé</Badge>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
