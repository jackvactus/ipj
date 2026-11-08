import {
  ArrowRight, Award, BookCheck, BookOpen, Check, CircleCheck, ClipboardCheck, Clock, Flame, Medal, NotebookPen, PlayCircle, Sparkles, SpellCheck, Trophy,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ActivityFeed } from "@/components/app/activity-feed";
import { Section, StatCard } from "@/components/app/page-header";
import { ProgressRing } from "@/components/app/progress-ring";
import { ModuleStateBadge } from "@/components/course/module-state";
import { Counter } from "@/components/motion";
import { BadgeMedal } from "@/components/student/badge-medal";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatDuration, formatScore, plural } from "@/lib/format";
import type { StudentSummary } from "@/lib/student";
import type { Activity } from "@/lib/types";
import { cn } from "@/lib/utils";

const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

function QuickAction({
  href, icon: Icon, title, text, tone, index,
}: { href: string; icon: LucideIcon; title: string; text: string; tone: string; index: number }) {
  return (
    <Link href={href} className="stagger lift-card group flex items-center gap-3 p-4" style={order(index)}>
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3", tone)}>
        <Icon aria-hidden className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-snug">{title}</span>
        <span className="line-clamp-2 text-sm leading-snug text-muted-foreground">{text}</span>
      </span>
      <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-primary" />
    </Link>
  );
}

function Hero({ salutation, firstName, summary }: { salutation: string; firstName: string; summary: StudentSummary }) {
  const { resume, resumeModule, outline, level, streak, percent, progress } = summary;
  const hasStarted = progress.size > 0;
  return (
    <section aria-label="Reprendre" className="relative isolate overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-lift">
      <span aria-hidden className="aurora -left-20 -top-24 h-80 w-80 bg-primary/55" />
      <span aria-hidden className="aurora -bottom-28 left-1/4 h-72 w-72 bg-highlight/30 [animation-delay:-7s]" />
      <div className="photo-fade relative h-52 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[60%]">
        <Photo name="bureau-plantes" alt="" priority sizes="(min-width: 1024px) 42rem, 100vw" />
      </div>
      <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-ink/70 to-transparent to-60% md:block" />

      <div className="sidebar-card absolute right-5 top-5 z-10 hidden p-2.5 md:block">
        <ProgressRing value={percent} size={84} stroke={8} label="Progression globale" className="text-highlight [&>span]:text-lg [&>span]:text-ink-foreground" />
      </div>

      <div className="relative -mt-8 p-6 pt-0 sm:p-9 sm:pt-0 md:mt-0 md:pt-9">
        <div className="min-w-0 max-w-xl">
          <h1 className="text-3xl font-extrabold sm:text-[2.4rem]">{firstName ? `${salutation} ${firstName} !` : `${salutation} !`}</h1>
          <p className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
            <span className="sidebar-card inline-flex items-center gap-1.5 px-3 py-1"><Sparkles aria-hidden className="h-4 w-4 text-highlight" /> Niveau {level.rank} · {level.title}</span>
            <span className="sidebar-card inline-flex items-center gap-1.5 px-3 py-1">
              <Flame aria-hidden className={cn("h-4 w-4 text-highlight", streak.current > 0 && "flame")} />
              {streak.current > 0 ? plural(streak.current, "jour de suite", "jours de suite") : "Aucune série en cours"}
            </span>
            <span className="sidebar-card inline-flex items-center px-3 py-1 md:hidden">{percent} % de la formation</span>
          </p>
          <p className="eyebrow mt-7 text-highlight">
            {!resume ? "Formation terminée" : hasStarted ? "Reprendre où vous en étiez" : "Commencer la formation"}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold sm:text-3xl">{resume ? resume.title : "Bravo, toutes les leçons sont terminées !"}</h2>
          {resumeModule && <p className="mt-1 text-ink-foreground/75">Module {outline.modules.indexOf(resumeModule) + 1} · {resumeModule.title}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg" variant="warm" className="shine">
              {resume ? (
                <Link href={`/apprendre/${resume.slug}`}>
                  {hasStarted ? "Reprendre" : "Commencer ma première leçon"} <ArrowRight aria-hidden className="ml-2 h-5 w-5" />
                </Link>
              ) : (
                <Link href="/etudiant/evaluations">Voir les évaluations</Link>
              )}
            </Button>
            <Button asChild size="lg" variant="outline-light"><Link href="/etudiant/cours">Tous mes cours</Link></Button>
          </div>
        </div>
      </div>

      <div className="relative border-t border-ink-foreground/10 bg-ink/65 px-6 py-3 backdrop-blur-sm sm:px-9">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-bold">{level.xp} points</span>
          <span className="text-ink-foreground/70">{level.nextTitle ? `${level.toNext} pts avant « ${level.nextTitle} »` : "Niveau maximal"}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-foreground/15">
          <div className="bar-fill h-full rounded-full bg-gradient-to-r from-highlight to-warning" style={{ width: `${level.percent}%` }} />
        </div>
      </div>
    </section>
  );
}

/** Le parcours sous forme de chemin : chaque module est une étape. */
function Journey({ summary }: { summary: StudentSummary }) {
  return (
    <ol>
      {summary.moduleStates.map(({ module: m, percent, state, done, total }, i) => {
        const last = i === summary.moduleStates.length - 1;
        return (
          <li key={m.id} className="stagger relative flex gap-3 pb-3 sm:gap-4" style={order(i)}>
            {!last && <span aria-hidden className={cn("absolute bottom-0 left-[1.15rem] top-10 w-0.5 rounded-full", state === "done" ? "bg-success" : "bg-border")} />}
            <span
              className={cn(
                "relative z-10 mt-2 grid h-[2.4rem] w-[2.4rem] shrink-0 place-items-center rounded-full border-2 font-display font-bold",
                state === "done" && "border-success bg-success text-success-foreground",
                state === "started" && "border-primary bg-primary/10 text-primary",
                state === "todo" && "bg-card text-muted-foreground",
              )}
            >
              {state === "done" ? <Check aria-hidden className="h-5 w-5" /> : i + 1}
            </span>
            <Link href={`/etudiant/cours#${m.slug}`} className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-accent/60">
              <span className="photo-zoom relative hidden h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:block">
                <Photo name={m.cover_image} alt="" sizes="5rem" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 font-bold">{m.title}</span>
                  <ModuleStateBadge state={state} />
                </span>
                <span className="mt-1.5 flex items-center gap-3">
                  <Progress value={percent} aria-label={`Progression du module ${m.title}`} className="h-2" />
                  <span className="shrink-0 text-sm text-muted-foreground">{done}/{total}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function WeekCard({ summary }: { summary: StudentSummary }) {
  const { week, streak } = summary;
  const activeDays = week.filter((d) => d.active).length;
  return (
    <Section title="Votre semaine" description={`${plural(activeDays, "jour actif", "jours actifs")} sur 7 · record : ${plural(streak.longest, "jour")}`}>
      <ul className="flex justify-between gap-1">
        {week.map((day, index) => (
          <li key={day.key} className="stagger flex flex-col items-center gap-1.5 text-sm font-bold text-muted-foreground" style={order(index)}>
            <span
              className={cn(
                "grid h-9 w-9 place-items-center rounded-full border-2 transition-colors",
                day.active && "border-transparent bg-highlight text-highlight-foreground shadow-warm",
                day.isToday && !day.active && "border-highlight",
                day.isFuture && "opacity-50",
              )}
            >
              {day.active && <Flame aria-hidden className="h-4 w-4" />}
            </span>
            <span aria-hidden className={day.isToday ? "text-highlight" : undefined}>{day.label}</span>
            <span className="sr-only">{day.key} : {day.active ? "actif" : "pas d'activité"}</span>
          </li>
        ))}
      </ul>
      <Button asChild variant="ghost" size="sm" className="mt-3 w-full"><Link href="/etudiant/objectifs">Régler mes objectifs</Link></Button>
    </Section>
  );
}

function BadgesCard({ summary }: { summary: StudentSummary }) {
  const { badges, upcomingBadge } = summary;
  const earned = badges.filter((b) => b.earned);
  return (
    <Section
      title="Succès"
      description={`${earned.length} sur ${badges.length} obtenus`}
      actions={<Button asChild variant="ghost" size="sm"><Link href="/etudiant/succes">Tout voir</Link></Button>}
    >
      {earned.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-2">
          {earned.slice(-5).reverse().map((badge) => (
            <li key={badge.id} title={badge.title}><BadgeMedal badge={badge} size="sm" /><span className="sr-only">{badge.title}</span></li>
          ))}
        </ul>
      )}
      {upcomingBadge ? (
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
          <BadgeMedal badge={upcomingBadge} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-snug">{upcomingBadge.title}</p>
            <p className="truncate text-sm text-muted-foreground">{upcomingBadge.description}</p>
            <Progress value={upcomingBadge.percent} aria-label={`Progression : ${upcomingBadge.percent} %`} className="mt-1.5 h-1.5" />
          </div>
        </div>
      ) : (
        <p className="font-bold text-success">Tous les succès sont obtenus. Bravo !</p>
      )}
    </Section>
  );
}

function FinalExamCard({ summary }: { summary: StudentSummary }) {
  const { finalExam, certificate, attempts } = summary;
  if (!finalExam) return null;
  const tries = attempts.filter((a) => a.assessment_id === finalExam.id);
  return (
    <section className="surface overflow-hidden">
      <div className="flex items-center gap-3 bg-gradient-to-r from-primary to-primary/75 p-5 text-primary-foreground">
        <Trophy aria-hidden className="h-6 w-6" />
        <h2 className="text-xl font-bold">Examen final</h2>
      </div>
      <div className="p-5">
        {certificate ? (
          <>
            <p className="flex items-center gap-2 font-bold text-success"><CircleCheck aria-hidden className="h-5 w-5" /> Réussi avec {formatScore(certificate.score)}</p>
            <Button asChild className="mt-3 w-full"><Link href="/etudiant/attestation"><Award aria-hidden className="mr-2 h-4 w-4" /> Voir mon attestation</Link></Button>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">
              {tries.length === 0
                ? `Pas encore passé. Il faut ${finalExam.pass_score} % pour obtenir l'attestation.`
                : `${plural(tries.length, "tentative")}${finalExam.max_attempts ? ` sur ${finalExam.max_attempts}` : ""}. Il faut ${finalExam.pass_score} % pour réussir.`}
            </p>
            <Button asChild variant="outline" className="mt-3 w-full"><Link href={`/evaluation/${finalExam.id}`}>Accéder à l&apos;examen</Link></Button>
          </>
        )}
      </div>
    </section>
  );
}

export function StudentDashboardView({
  salutation, firstName, summary, activities, switcher,
}: {
  salutation: string;
  firstName: string;
  summary: StudentSummary;
  activities: Activity[];
  switcher?: React.ReactNode;
}) {
  const { resume, lessons, completedLessons, completedModules, startedModules, outline, seconds, attempts, openAssessments } = summary;
  const best = attempts.reduce<number | null>((max, a) => Math.max(max ?? 0, Number(a.score ?? 0)), null);
  const remaining = lessons.length - completedLessons;
  const notStarted = outline.modules.length - completedModules - startedModules;

  return (
    <>
      {switcher}
      <Hero salutation={salutation} firstName={firstName} summary={summary} />

      <section aria-label="Actions rapides" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QuickAction index={0} href={resume ? `/apprendre/${resume.slug}` : "/etudiant/cours"} icon={PlayCircle} title="Continuer" text={resume?.title ?? "Revoir mes cours"} tone="bg-highlight/15 text-highlight" />
        <QuickAction index={1} href="/etudiant/evaluations" icon={ClipboardCheck} title="M'entraîner" text={openAssessments.length ? plural(openAssessments.length, "évaluation disponible", "évaluations disponibles") : "QCM et examens"} tone="bg-primary/15 text-primary" />
        <QuickAction index={2} href="/etudiant/glossaire" icon={SpellCheck} title="Réviser les mots" text="Le glossaire de la formation" tone="bg-warning/15 text-warning" />
        <QuickAction index={3} href="/etudiant/carnet" icon={NotebookPen} title="Mon carnet" text="Noter une idée, une astuce" tone="bg-success/15 text-success" />
      </section>

      <section aria-label="Chiffres clés" className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard className="stagger" icon={BookCheck} label="Leçons terminées" value={<><Counter value={completedLessons} /> / {lessons.length}</>} hint={remaining > 0 ? `${remaining} à terminer` : "Toutes terminées"} />
        <StatCard className="stagger [--i:1]" icon={BookOpen} label="Modules terminés" value={<><Counter value={completedModules} /> / {outline.modules.length}</>} hint={`${startedModules} en cours, ${notStarted} non commencé${notStarted > 1 ? "s" : ""}`} />
        <StatCard className="stagger [--i:2]" icon={Clock} label="Temps d'apprentissage" value={formatDuration(Math.round(seconds / 60))} />
        <StatCard className="stagger [--i:3]" icon={Medal} label="Meilleure note" value={formatScore(best)} hint={attempts.length ? plural(attempts.length, "évaluation passée", "évaluations passées") : "Aucune évaluation passée"} />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Section title="Votre parcours" description="Une étape après l'autre, à votre rythme." actions={<Button asChild variant="ghost" size="sm"><Link href="/etudiant/cours">Tous les cours</Link></Button>}>
          <Journey summary={summary} />
        </Section>

        <div className="space-y-6">
          <WeekCard summary={summary} />
          <BadgesCard summary={summary} />
          <FinalExamCard summary={summary} />
          <Section title="Dernières activités">
            <ActivityFeed items={activities} empty="Vos activités apparaîtront ici dès votre première leçon." />
          </Section>
          {attempts.length > 0 && (
            <Section title="Derniers résultats" actions={<Button asChild variant="ghost" size="sm"><Link href="/etudiant/resultats">Historique</Link></Button>}>
              <ul className="-my-2 divide-y">
                {attempts.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <Link href={`/evaluation/resultat/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:underline">
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{a.assessments.title}</span>
                        <span className="block text-sm text-muted-foreground">{formatDate(a.submitted_at)}</span>
                      </span>
                      <span className={a.passed ? "shrink-0 font-bold text-success" : "shrink-0 font-bold text-destructive"}>{formatScore(a.score)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
