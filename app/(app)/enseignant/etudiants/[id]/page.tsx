import { AlertTriangle, ArrowLeft, Award, BookCheck, ClipboardList, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityFeed } from "@/components/app/activity-feed";
import { PageHeader, Section, StatCard } from "@/components/app/page-header";
import { UserAvatar } from "@/components/app/user-avatar";
import { ModuleStateBadge } from "@/components/course/module-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireRole } from "@/lib/auth";
import { avatarUrl } from "@/lib/avatar";
import { flattenLessons, getActivities, getOutline, getProgressMap, getScoredAttempts, moduleProgress } from "@/lib/course";
import { isUuid, rows, unwrap } from "@/lib/errors";
import { formatDate, formatDateTime, formatDuration, formatScore } from "@/lib/format";
import { riskReasons } from "@/lib/insights";
import { createClient } from "@/lib/supabase/server";
import type { Profile, StudentOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Fiche étudiant" };

export default async function StudentDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!isUuid(params.id)) notFound();
  const viewer = await requireRole("teacher", "admin");
  const supabase = await createClient();

  // RLS ne renvoie le profil que si l'enseignant peut suivre cet étudiant.
  const { data: student } = await supabase.from("profiles").select("*").eq("id", params.id).maybeSingle();
  if (!student) notFound();
  const profile = student as Profile;

  const [outline, progress, attempts, activities, certificateRows, overviewResult] = await Promise.all([
    getOutline(),
    getProgressMap(params.id),
    getScoredAttempts(params.id),
    getActivities(params.id, 8),
    supabase.from("certificates").select("code, issued_at").eq("user_id", params.id).limit(1),
    supabase.rpc("student_overview"),
  ]);
  const certificate = rows<{ code: string; issued_at: string }>(certificateRows)[0] ?? null;
  const row = (unwrap(overviewResult) as StudentOverview).students.find((s) => s.id === params.id);
  const reasons = row && !row.certificate_code ? riskReasons(row) : [];

  const lessons = outline ? flattenLessons(outline) : [];
  const completed = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
  const seconds = [...progress.values()].reduce((sum, p) => sum + p.time_spent_seconds, 0);
  const lastActivity = [...progress.values()].map((p) => p.last_viewed_at).sort().at(-1);

  return (
    <>
      <Link href="/enseignant" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Tous les étudiants
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <UserAvatar name={profile.full_name || profile.email} url={await avatarUrl(profile.avatar_path)} className="h-16 w-16 text-2xl" />
        <div className="min-w-0 flex-1">
          <PageHeader title={profile.full_name || profile.email} description={`${profile.email} · dernière activité : ${formatDate(lastActivity)}`} />
        </div>
        {viewer.role === "admin" && (
          <Button asChild variant="outline"><Link href={`/admin/utilisateurs/${profile.id}`}>Gérer le compte</Link></Button>
        )}
      </div>

      {reasons.length > 0 && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border-l-4 border-warning bg-warning/10 p-4 font-bold">
          <AlertTriangle aria-hidden className="mt-1 h-4 w-4 shrink-0 text-warning" /> {reasons.join(" · ")}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BookCheck} label="Leçons terminées" value={`${completed} / ${lessons.length}`} />
        <StatCard icon={Clock} label="Temps d'apprentissage" value={formatDuration(Math.round(seconds / 60))} />
        <StatCard icon={ClipboardList} label="Évaluations passées" value={attempts.length} />
        <StatCard icon={Award} label="Attestation" value={certificate ? "Obtenue" : "Non"} hint={certificate ? formatDate(certificate.issued_at) : undefined} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Progression par module">
          <ul className="space-y-4">
            {outline?.modules.map((m, i) => {
              const p = moduleProgress(m, progress);
              return (
                <li key={m.id}>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 font-bold">{i + 1}. {m.title}</span>
                    <ModuleStateBadge state={p.state} />
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress value={p.percent} aria-label={`Progression : ${p.percent} %`} className="h-2" />
                    <span className="shrink-0 text-sm text-muted-foreground">{p.done}/{p.total}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
        <div className="space-y-6">
          <Section title="Résultats">
            {attempts.length === 0 ? (
              <p className="text-muted-foreground">Aucune évaluation passée.</p>
            ) : (
              <ul className="-my-2 divide-y">
                {attempts.map((a) => (
                  <li key={a.id}>
                    <Link href={`/evaluation/resultat/${a.id}`} className="flex items-center justify-between gap-3 py-3 hover:underline">
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{a.assessments.title}</span>
                        <span className="block text-sm text-muted-foreground">{formatDateTime(a.submitted_at)}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-bold">{formatScore(a.score)}</span>
                        {a.passed && <Badge className="bg-success text-success-foreground hover:bg-success">Réussi</Badge>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Dernières activités">
            <ActivityFeed items={activities} empty="Aucune activité pour le moment." />
          </Section>
        </div>
      </div>
    </>
  );
}
