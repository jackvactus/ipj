import { Activity, Clock, GraduationCap, Target } from "lucide-react";
import type { Metadata } from "next";
import { ChartCard, SimpleBarChart } from "@/components/app/charts";
import { PageHeader, Section, StatCard } from "@/components/app/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { formatDuration, formatScore } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { StaffInsights } from "@/lib/types";

export const metadata: Metadata = { title: "Statistiques" };

type ModuleStat = {
  id: string;
  title: string;
  formation: string;
  lessons: number;
  started: number;
  finished: number;
  minutes: number;
  attempts: number;
  average_score: number | null;
  pass_rate: number | null;
};

export default async function StatisticsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [moduleResult, insightResult] = await Promise.all([supabase.rpc("admin_module_stats"), supabase.rpc("staff_insights")]);
  const modules = unwrap(moduleResult) as ModuleStat[];
  const insights = unwrap(insightResult) as StaffInsights;

  const minutes = modules.reduce((sum, m) => sum + Number(m.minutes), 0);
  const label = (index: number) => `M${index + 1}`;

  return (
    <>
      <PageHeader title="Statistiques" description="Calculées à partir de l'activité réelle des étudiants." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Activity} label="Évaluations passées" value={insights.attempts} />
        <StatCard icon={Target} label="Taux de réussite" value={formatScore(insights.pass_rate)} />
        <StatCard icon={Clock} label="Temps de lecture cumulé" value={formatDuration(minutes)} />
        <StatCard icon={GraduationCap} label="Modules" value={modules.length} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Étudiants par module" description="Ceux qui ont ouvert au moins une leçon">
          <SimpleBarChart name="Étudiants" data={modules.map((m, i) => ({ label: label(i), value: Number(m.started) }))} />
        </ChartCard>
        <ChartCard title="Modules terminés" description="Toutes les leçons du module sont terminées">
          <SimpleBarChart name="Étudiants" data={modules.map((m, i) => ({ label: label(i), value: Number(m.finished) }))} />
        </ChartCard>
      </div>

      <h2 className="mb-3 mt-8 text-xl font-bold">Détail par module</h2>
      <div className="surface overflow-x-auto">
        <Table className="min-w-[52rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Module</TableHead>
              <TableHead>Leçons</TableHead>
              <TableHead>Commencé</TableHead>
              <TableHead>Terminé</TableHead>
              <TableHead>Temps</TableHead>
              <TableHead>Évaluations</TableHead>
              <TableHead>Moyenne</TableHead>
              <TableHead>Réussite</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {modules.map((m, i) => (
              <TableRow key={m.id}>
                <TableCell className="font-bold">{label(i)} · {m.title}</TableCell>
                <TableCell>{m.lessons}</TableCell>
                <TableCell>{m.started}</TableCell>
                <TableCell>{m.finished}</TableCell>
                <TableCell className="whitespace-nowrap">{Number(m.minutes) ? formatDuration(Number(m.minutes)) : "—"}</TableCell>
                <TableCell>{m.attempts}</TableCell>
                <TableCell>{m.average_score === null ? "—" : formatScore(m.average_score)}</TableCell>
                <TableCell>{m.pass_rate === null ? "—" : formatScore(m.pass_rate)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {insights.hardest_questions.length > 0 && (
        <Section title="Questions les moins bien réussies" description="Les notions à retravailler en priorité." className="mt-6">
          <ul className="divide-y">
            {insights.hardest_questions.map((q) => (
              <li key={q.prompt} className="flex items-center justify-between gap-4 py-2.5">
                <span className="min-w-0"><span className="block font-bold">{q.prompt}</span>{q.lesson && <span className="text-sm text-muted-foreground">{q.lesson}</span>}</span>
                <span className="shrink-0 font-bold text-warning">{formatScore(q.error_rate)} d&apos;erreurs</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
