import { CalendarDays, Clock, Flame, Gauge } from "lucide-react";
import { ChartCard, SimpleAreaChart, SimpleBarChart, type ChartDatum } from "@/components/app/charts";
import { Section } from "@/components/app/page-header";
import { ActivityHeatmap } from "@/components/student/activity-heatmap";
import { PageBanner } from "@/components/student/page-banner";
import { Progress } from "@/components/ui/progress";
import { moduleLessons } from "@/lib/course-outline";
import { formatDuration, plural } from "@/lib/format";
import { activityCalendar, dayKey, weeklySeries } from "@/lib/gamification";
import type { StudentSummary } from "@/lib/student";

export function ProgressionView({ summary }: { summary: StudentSummary }) {
  const { events, activeDays, today, streak, seconds, attempts, moduleStates, progress, percent } = summary;

  const counts = new Map<string, number>();
  for (const event of events) {
    const key = dayKey(event.created_at);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const day of activeDays) if (!counts.has(day)) counts.set(day, 1);

  const completedDates = events.filter((e) => e.type === "lesson.completed").map((e) => dayKey(e.created_at));
  const perWeek = weeklySeries(completedDates, today);

  const scores: ChartDatum[] = [...attempts]
    .filter((a) => a.submitted_at)
    .reverse()
    .slice(-12)
    .map((a) => {
      const [, month, day] = dayKey(a.submitted_at as string).split("-");
      return { label: `${day}/${month}`, value: Math.round(Number(a.score ?? 0)) };
    });

  const modules = moduleStates.map((state) => ({
    ...state,
    seconds: moduleLessons(state.module).reduce((sum, l) => sum + (progress.get(l.id)?.time_spent_seconds ?? 0), 0),
  }));
  const longest = Math.max(1, ...modules.map((m) => m.seconds));
  const uniqueDays = new Set(activeDays).size;

  return (
    <>
      <PageBanner
        eyebrow="Ma progression"
        title="Vos statistiques"
        description="Tout ce que vous avez accompli, jour après jour."
        photo="reseau-lumineux"
        position="30% 30%"
        stats={[
          { icon: Gauge, label: "de la formation", value: `${percent} %` },
          { icon: Clock, label: "d'apprentissage", value: formatDuration(Math.round(seconds / 60)) },
          { icon: CalendarDays, label: "actifs au total", value: plural(uniqueDays, "jour") },
          { icon: Flame, label: "record de série", value: plural(streak.longest, "jour") },
        ]}
      />

      <Section title="Calendrier d'activité" description="Chaque case est une journée : plus elle est foncée, plus vous avez travaillé.">
        <ActivityHeatmap grid={activityCalendar(counts, today, 44)} />
      </Section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Leçons terminées par semaine" description="Sur les 8 dernières semaines">
          <SimpleBarChart data={perWeek} name="Leçons" />
        </ChartCard>
        <ChartCard title="Évolution de vos notes" description={scores.length ? "Vos dernières évaluations, en %" : "Passez une évaluation pour voir la courbe"}>
          {scores.length > 0 ? (
            <SimpleAreaChart data={scores} name="Note (%)" />
          ) : (
            <p className="grid h-full place-items-center text-muted-foreground">Aucune note pour le moment.</p>
          )}
        </ChartCard>
      </div>

      <Section title="Module par module" description="Votre avancement et le temps passé." className="mt-6">
        <ul className="space-y-4">
          {modules.map(({ module: m, percent: done, seconds: spent }, index) => (
            <li key={m.id} className="stagger" style={{ "--i": index } as React.CSSProperties}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="min-w-0 font-bold">{index + 1}. {m.title}</p>
                <p className="text-sm text-muted-foreground">{done} % · {formatDuration(Math.round(spent / 60))}</p>
              </div>
              <Progress value={done} aria-label={`Avancement du module ${m.title}`} className="mt-1.5 h-2" />
              <div aria-hidden className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                <div className="bar-fill h-full rounded-full bg-highlight/70" style={{ width: `${(100 * spent) / longest}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-4 rounded-full bg-primary" /> Avancement</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-4 rounded-full bg-highlight/70" /> Temps passé, comparé aux autres modules</span>
        </p>
      </Section>
    </>
  );
}
