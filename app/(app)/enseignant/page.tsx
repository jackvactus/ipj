import { AlertTriangle, Award, CheckCircle2, GraduationCap, HelpCircle, Target, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivityFeed } from "@/components/app/activity-feed";
import { ChartCard, SimpleBarChart } from "@/components/app/charts";
import { EmptyState, PageHeader, Section, StatCard } from "@/components/app/page-header";
import { OnlineCoursesPanel } from "@/components/online-courses";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hasPermission, requireRole } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { formatDate, formatScore } from "@/lib/format";
import { studentsAtRisk } from "@/lib/insights";
import { createClient } from "@/lib/supabase/server";
import type { StaffInsights, StudentOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Suivi des étudiants" };

export default async function TeacherPage() {
  const profile = await requireRole("teacher", "admin");
  const supabase = await createClient();
  const [overviewResult, insightsResult] = await Promise.all([supabase.rpc("student_overview"), supabase.rpc("staff_insights")]);
  const { students, total_lessons: totalLessons } = unwrap(overviewResult) as StudentOverview;
  const insights = unwrap(insightsResult) as StaffInsights;

  const scores = students.filter((s) => s.average_score !== null).map((s) => Number(s.average_score));
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const averageProgress = students.length
    ? Math.round(students.reduce((sum, s) => sum + Number(s.progress), 0) / students.length)
    : 0;
  const atRisk = studentsAtRisk(students);
  const seesAll = profile.role === "admin" || hasPermission(profile, "students.view_all");

  const buckets = [
    { label: "0 %", test: (p: number) => p === 0 },
    { label: "1-49 %", test: (p: number) => p > 0 && p < 50 },
    { label: "50-99 %", test: (p: number) => p >= 50 && p < 100 },
    { label: "100 %", test: (p: number) => p >= 100 },
  ].map((b) => ({ label: b.label, value: students.filter((s) => b.test(Number(s.progress))).length }));

  return (
    <>
      <PageHeader
        title="Suivi des étudiants"
        description={seesAll ? "Tous les étudiants de la plateforme." : "Les étudiants qui vous sont attribués."}
        actions={<Button asChild variant="outline"><Link href="/enseignant/resultats">Résultats détaillés</Link></Button>}
      />
      {students.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Aucun étudiant pour le moment">
          {seesAll ? "Les étudiants apparaîtront ici après leur inscription." : "Un administrateur doit vous attribuer des étudiants."}
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard icon={GraduationCap} label="Étudiants" value={students.length} />
            <StatCard icon={TrendingUp} label="Progression moyenne" value={`${averageProgress} %`} hint={`sur ${totalLessons} leçons`} />
            <StatCard icon={Target} label="Note moyenne" value={formatScore(average)} />
            <StatCard icon={CheckCircle2} label="Taux de réussite" value={formatScore(insights.pass_rate)} hint={`${insights.attempts} tentative${insights.attempts > 1 ? "s" : ""}`} />
            <StatCard icon={Award} label="Attestations" value={students.filter((s) => s.certificate_code).length} />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Section title="Étudiants en difficulté" description="Inactivité prolongée, note faible ou échecs répétés.">
              {atRisk.length === 0 ? (
                <p className="flex items-center gap-2 text-muted-foreground"><CheckCircle2 aria-hidden className="h-5 w-5 text-success" /> Aucun étudiant ne présente de signal d&apos;alerte.</p>
              ) : (
                <ul className="-my-2 divide-y">
                  {atRisk.slice(0, 6).map(({ student, reasons }) => (
                    <li key={student.id}>
                      <Link href={`/enseignant/etudiants/${student.id}`} className="flex items-start gap-3 py-2.5 hover:underline">
                        <AlertTriangle aria-hidden className="mt-1 h-4 w-4 shrink-0 text-warning" />
                        <span className="min-w-0">
                          <span className="block font-bold">{student.full_name || student.email}</span>
                          <span className="block text-sm text-muted-foreground">{reasons.join(" · ")}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Questions les plus manquées" description="Les notions à reprendre avec le groupe.">
              {insights.hardest_questions.length === 0 ? (
                <p className="flex items-center gap-2 text-muted-foreground"><HelpCircle aria-hidden className="h-5 w-5" /> Rien à signaler pour le moment.</p>
              ) : (
                <ul className="-my-2 divide-y">
                  {insights.hardest_questions.slice(0, 6).map((q) => (
                    <li key={q.prompt} className="flex items-start justify-between gap-3 py-2.5">
                      <span className="min-w-0">
                        <span className="block font-bold leading-snug">{q.prompt}</span>
                        {q.lesson && <span className="block text-sm text-muted-foreground">{q.lesson}</span>}
                      </span>
                      <span className="shrink-0 rounded-full bg-destructive/10 px-2 text-sm font-bold text-destructive">{formatScore(q.error_rate)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <ChartCard title="Répartition de la progression" description="Nombre d'étudiants par niveau d'avancement">
              <SimpleBarChart data={buckets} name="Étudiants" />
            </ChartCard>

            <Section title="Activités récentes">
              <ActivityFeed items={insights.recent_activities.slice(0, 6)} empty="Aucune activité pour le moment." />
            </Section>
          </div>

          <div className="surface mt-6 overflow-x-auto">
            <Table className="min-w-[46rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Étudiant</TableHead>
                  <TableHead className="w-48">Progression</TableHead>
                  <TableHead>Note moyenne</TableHead>
                  <TableHead>Évaluations</TableHead>
                  <TableHead>Dernière activité</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link href={`/enseignant/etudiants/${s.id}`} className="font-bold hover:underline">{s.full_name || s.email}</Link>
                      <span className="block text-sm text-muted-foreground">{s.email}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Number(s.progress)} aria-label={`Progression : ${s.progress} %`} className="h-2" />
                        <span className="shrink-0 text-sm font-bold">{Number(s.progress)} %</span>
                      </div>
                    </TableCell>
                    <TableCell>{formatScore(s.average_score)}</TableCell>
                    <TableCell>{s.attempts}</TableCell>
                    <TableCell>{formatDate(s.last_activity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      <OnlineCoursesPanel className="mt-8" description="Les cours en ligne du tronc commun, à recommander à vos étudiants. Chaque cours s'ouvre dans un nouvel onglet." />
    </>
  );
}
