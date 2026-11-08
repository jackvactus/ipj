import { ArrowDownRight, ArrowUpRight, Download, Minus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReportActions } from "@/components/admin/report-actions";
import { ChartCard, SimpleAreaChart, SimpleBarChart } from "@/components/app/charts";
import { PageHeader, Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { reportRows, type ActivityReport } from "@/lib/report";
import { SCHOOL } from "@/lib/school";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Rapports" };
export const dynamic = "force-dynamic";

const PERIODS = [
  { days: 7, label: "7 jours" },
  { days: 30, label: "30 jours" },
  { days: 90, label: "3 mois" },
  { days: 365, label: "1 an" },
];

const shortDate = (value: string) => {
  const [, month, day] = value.split("-");
  return `${day}/${month}`;
};

const TRENDS = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

export default async function ReportsPage(props: { searchParams: Promise<{ jours?: string }> }) {
  const { jours } = await props.searchParams;
  const admin = await requireRole("admin");
  const days = PERIODS.find((p) => p.days === Number(jours))?.days ?? 30;
  const supabase = await createClient();
  const report = unwrap(await supabase.rpc("admin_activity_report", { p_days: days })) as ActivityReport;
  const metrics = reportRows(report);

  return (
    <>
      <PageHeader
        title="Rapport d'activité"
        description={`${SCHOOL.name} : du ${formatDate(report.from)} au ${formatDate(report.to)}, comparé à la période précédente.`}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href={`/api/admin/export?type=rapport&jours=${days}`}><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</a></Button>
            <ReportActions days={days} adminEmail={admin.email} />
          </div>
        }
      />

      <nav aria-label="Période du rapport" className="no-print mb-6 flex flex-wrap gap-2">
        {PERIODS.map((period) => (
          <Button key={period.days} asChild size="sm" variant={period.days === days ? "default" : "outline"}>
            <Link href={`/admin/rapports?jours=${period.days}`} prefetch={false}>{period.label}</Link>
          </Button>
        ))}
      </nav>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map((metric) => {
          const Trend = metric.trend ? TRENDS[metric.trend] : null;
          return (
            <div key={metric.key} className="surface flex flex-col-reverse p-4">
              <dd className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                {Trend && <Trend aria-hidden className="h-4 w-4" />} {metric.delta ?? "Pas de comparaison"}
              </dd>
              <dd className="font-display text-2xl font-extrabold">{metric.value}</dd>
              <dt className="text-sm font-bold text-muted-foreground">{metric.label}</dt>
            </div>
          );
        })}
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Étudiants actifs" description="Par jour">
          <SimpleAreaChart name="Étudiants actifs" data={report.by_day.map((d) => ({ label: shortDate(d.day), value: d.learners }))} />
        </ChartCard>
        <ChartCard title="Leçons terminées" description="Par jour">
          <SimpleBarChart name="Leçons terminées" data={report.by_day.map((d) => ({ label: shortDate(d.day), value: d.lessons }))} />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Modules les plus suivis" description="Leçons terminées sur la période.">
          {report.modules.length === 0 ? (
            <p className="text-muted-foreground">Aucune leçon terminée sur cette période.</p>
          ) : (
            <ol className="divide-y">
              {report.modules.map((m) => (
                <li key={m.title} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 truncate">{m.title}</span><span className="font-bold">{m.lessons}</span></li>
              ))}
            </ol>
          )}
        </Section>
        <Section title="Étudiants les plus actifs" description="Nombre d'actions sur la période.">
          {report.top_students.length === 0 ? (
            <p className="text-muted-foreground">Aucune activité sur cette période.</p>
          ) : (
            <ol className="divide-y">
              {report.top_students.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/enseignant/etudiants/${s.id}`} prefetch={false} className="min-w-0 truncate hover:underline">{s.name}</Link>
                  <span className="font-bold">{s.actions}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </>
  );
}
