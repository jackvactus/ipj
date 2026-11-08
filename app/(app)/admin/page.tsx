import { Activity, Award, BookCheck, BookOpen, ClipboardList, Download, FileQuestion, GraduationCap, Layers, Mail, PenLine, Send, Target, TrendingUp, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivityFeed } from "@/components/app/activity-feed";
import { ChartCard, SimpleAreaChart, SimpleBarChart } from "@/components/app/charts";
import { PageHeader, Section, StatCard } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { formatDateTime, formatScore, KIND_LABELS, plural } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { AdminStats } from "@/lib/types";

export const metadata: Metadata = { title: "Vue d'ensemble" };

const shortDate = (value: string) => {
  const [, month, day] = value.split("-");
  return `${day}/${month}`;
};

export default async function AdminDashboard() {
  await requireRole("admin");
  const supabase = await createClient();
  const s = unwrap(await supabase.rpc("admin_stats")) as AdminStats;
  const { data: emailSettings } = await supabase.from("email_settings").select("host, last_test_ok").maybeSingle();
  const emailsReady = !!emailSettings?.host && emailSettings.last_test_ok === true;

  const catalog = [
    { icon: Layers, label: "Formations", value: s.catalog.formations, href: "/admin/formations" },
    { icon: BookOpen, label: "Modules", value: s.catalog.modules, href: "/admin/contenus" },
    { icon: BookCheck, label: "Leçons", value: s.catalog.lessons, href: "/admin/contenus" },
    { icon: PenLine, label: "Exercices", value: s.catalog.exercises, href: "/admin/contenus" },
    { icon: ClipboardList, label: "QCM", value: s.catalog.quizzes, href: "/admin/evaluations" },
    { icon: GraduationCap, label: "Évaluations", value: s.catalog.evaluations, href: "/admin/evaluations" },
    { icon: FileQuestion, label: "Questions", value: s.catalog.questions, href: "/admin/evaluations" },
  ];

  return (
    <>
      <PageHeader
        title="Vue d'ensemble"
        description={`Données réelles de la plateforme, au ${formatDateTime(s.generated_at)}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href="/api/admin/export?type=etudiants"><Download aria-hidden className="mr-2 h-4 w-4" /> Étudiants (CSV)</a></Button>
            <Button asChild variant="outline"><a href="/api/admin/export?type=resultats"><Download aria-hidden className="mr-2 h-4 w-4" /> Résultats (CSV)</a></Button>
          </div>
        }
      />

      {!emailsReady && (
        <Link href="/admin/emails" prefetch={false} className="surface surface-hover mb-6 flex items-center gap-3 border-warning/40 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning"><Send aria-hidden className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{emailSettings?.host ? "Votre serveur d'emails n'a pas réussi son test" : "Les emails ne sont pas encore configurés"}</span>
            <span className="block text-sm text-muted-foreground">Configurez votre serveur SMTP pour envoyer des emails depuis la plateforme.</span>
          </span>
          <span className="font-bold text-primary">Configurer</span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Utilisateurs" value={s.users.total} hint={`${s.users.students} étudiant(s), ${s.users.teachers} enseignant(s), ${s.users.admins} admin(s)`} />
        <StatCard icon={Activity} label="Actifs sur 7 jours" value={s.active_7d} hint={`${s.active_30d} sur 30 jours`} />
        <StatCard icon={TrendingUp} label="Progression globale" value={formatScore(s.global_progress)} hint={plural(s.lessons_completed, "leçon terminée", "leçons terminées")} />
        <StatCard icon={Target} label="Note moyenne" value={formatScore(s.average_score)} hint={`${s.attempts_submitted} tentatives, ${formatScore(s.pass_rate)} de réussite`} />
      </div>

      <section aria-label="Catalogue" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {catalog.map((item) => (
          <Link key={item.label} href={item.href} className="surface surface-hover p-4">
            <item.icon aria-hidden className="h-5 w-5 text-primary" />
            <p className="mt-2 font-display text-2xl font-extrabold">{item.value}</p>
            <p className="text-sm text-muted-foreground">{item.label}</p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Inscriptions" description="Par semaine, sur 12 semaines">
          <SimpleAreaChart name="Inscriptions" data={s.signups_by_week.map((w) => ({ label: shortDate(w.week), value: w.count }))} />
        </ChartCard>
        <ChartCard title="Activité" description="Étudiants actifs par jour, sur 14 jours">
          <SimpleAreaChart name="Étudiants actifs" data={s.activity_by_day.map((d) => ({ label: shortDate(d.day), value: d.learners }))} />
        </ChartCard>
        <ChartCard title="Leçons terminées par module">
          <SimpleBarChart name="Leçons terminées" data={s.modules.map((m, i) => ({ label: `M${i + 1}`, value: m.completions }))} />
        </ChartCard>
        <ChartCard title="Progression des étudiants" description="Nombre d'étudiants par tranche d'avancement">
          <SimpleBarChart
            name="Étudiants"
            data={(["0", "1-25", "26-50", "51-75", "76-99", "100"] as const).map((k) => ({ label: `${k} %`, value: s.progress_distribution[k] }))}
          />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><Award aria-hidden className="h-5 w-5 text-highlight" /> Résultats par évaluation ({s.certificates} attestation{s.certificates > 1 ? "s" : ""})</h2>
          <div className="surface overflow-x-auto">
            <Table className="min-w-[36rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Évaluation</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Tentatives</TableHead>
                  <TableHead>Moyenne</TableHead>
                  <TableHead>Réussite</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.assessments.filter((a) => a.attempts > 0).map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-bold"><Link href={`/enseignant/resultats?evaluation=${a.id}`} className="hover:underline">{a.title}</Link></TableCell>
                    <TableCell>{KIND_LABELS[a.kind]}</TableCell>
                    <TableCell>{a.attempts}</TableCell>
                    <TableCell>{formatScore(a.average_score)}</TableCell>
                    <TableCell>{formatScore(a.pass_rate)}</TableCell>
                  </TableRow>
                ))}
                {s.assessments.every((a) => a.attempts === 0) && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Aucune évaluation passée pour le moment.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>
        <div className="space-y-6">
          <Section title="Activités récentes">
            <ActivityFeed items={s.recent_activities.slice(0, 6)} empty="Aucune activité pour le moment." />
          </Section>
          {s.unread_messages > 0 && (
            <Link href="/admin/messages" className="surface surface-hover flex items-center gap-3 p-5 font-bold">
              <Mail aria-hidden className="h-5 w-5 text-highlight" /> {s.unread_messages} message{s.unread_messages > 1 ? "s" : ""} à traiter
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
