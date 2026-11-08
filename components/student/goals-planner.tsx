"use client";

import { CalendarCheck, Flag, Minus, Plus, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDuration, plural } from "@/lib/format";
import { shiftDay, type WeekDay } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const MIN_GOAL = 1;
const MAX_GOAL = 15;

type Plan = { lessons: number; days: number[] };

const DEFAULT_PLAN: Plan = { lessons: 3, days: [0, 2, 4] };

function load(key: string): Plan {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (value && Number.isInteger(value.lessons) && Array.isArray(value.days)) {
      return {
        lessons: Math.min(MAX_GOAL, Math.max(MIN_GOAL, value.lessons)),
        days: value.days.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) < 7),
      };
    }
  } catch {
    // Valeur illisible : on repart du programme par défaut.
  }
  return DEFAULT_PLAN;
}

const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

/** Objectif de la semaine et jours de travail, comparés à l'activité réelle. */
export function GoalsPlanner({
  userId, today, week, lessonsThisWeek, remainingLessons, remainingMinutes,
}: {
  userId: string;
  today: string;
  week: WeekDay[];
  lessonsThisWeek: number;
  remainingLessons: number;
  remainingMinutes: number;
}) {
  const storageKey = `ic3-plan-${userId}`;
  const [plan, setPlan] = useState<Plan>(DEFAULT_PLAN);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPlan(load(storageKey));
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan));
    } catch {
      // Stockage indisponible : le programme vaut pour cette visite.
    }
  }, [plan, ready, storageKey]);

  const percent = Math.min(100, Math.round((100 * lessonsThisWeek) / plan.lessons));
  const reached = lessonsThisWeek >= plan.lessons;
  const weeksLeft = Math.ceil(remainingLessons / plan.lessons);
  const finish = longDate.format(new Date(`${shiftDay(today, weeksLeft * 7)}T12:00:00Z`));

  const changeGoal = (delta: number) =>
    setPlan((p) => ({ ...p, lessons: Math.min(MAX_GOAL, Math.max(MIN_GOAL, p.lessons + delta)) }));

  const toggleDay = (index: number) =>
    setPlan((p) => ({ ...p, days: p.days.includes(index) ? p.days.filter((d) => d !== index) : [...p.days, index].sort() }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Objectif de la semaine" description="Combien de leçons voulez-vous terminer ?">
        <div className="flex items-center justify-center gap-5 py-2">
          <Button type="button" variant="outline" size="icon" onClick={() => changeGoal(-1)} disabled={plan.lessons <= MIN_GOAL} aria-label="Une leçon de moins">
            <Minus aria-hidden className="h-4 w-4" />
          </Button>
          <p aria-live="polite" className="text-center">
            <span className="block font-display text-5xl font-extrabold text-primary">{plan.lessons}</span>
            <span className="text-sm text-muted-foreground">leçon{plan.lessons > 1 ? "s" : ""} par semaine</span>
          </p>
          <Button type="button" variant="outline" size="icon" onClick={() => changeGoal(1)} disabled={plan.lessons >= MAX_GOAL} aria-label="Une leçon de plus">
            <Plus aria-hidden className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between gap-3 text-sm">
            <span className="font-bold">{reached ? "Objectif atteint, bravo !" : "Cette semaine"}</span>
            <span className="text-muted-foreground">{lessonsThisWeek} / {plan.lessons}</span>
          </div>
          <Progress value={percent} aria-label={`Objectif de la semaine : ${percent} %`} className="h-3" />
        </div>
      </Section>

      <Section title="Mes jours de travail" description="Choisissez les jours où vous vous réservez un moment.">
        <div role="group" aria-label="Jours de travail" className="grid grid-cols-7 gap-1.5">
          {week.map((day, index) => {
            const chosen = plan.days.includes(index);
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => toggleDay(index)}
                aria-pressed={chosen}
                aria-label={DAY_NAMES[index]}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border py-2.5 text-sm font-bold transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5",
                  chosen ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40",
                  day.isToday && !chosen && "border-highlight",
                )}
              >
                {DAY_NAMES[index].slice(0, 3)}
                <CalendarCheck aria-hidden className={cn("h-4 w-4", day.active ? "opacity-100" : "opacity-25")} />
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {plan.days.length ? `${plural(plan.days.length, "jour prévu", "jours prévus")} par semaine.` : "Aucun jour choisi pour le moment."} Le calendrier s&apos;allume les jours où vous avez travaillé.
        </p>
      </Section>

      <Section title="À ce rythme" className="lg:col-span-2">
        {remainingLessons === 0 ? (
          <p className="flex items-center gap-2 font-bold text-success"><Flag aria-hidden className="h-5 w-5" /> Toutes les leçons sont terminées !</p>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/60 p-4">
              <dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><Target aria-hidden className="h-4 w-4" /> Reste à faire</dt>
              <dd className="mt-1 font-display text-2xl font-bold">{plural(remainingLessons, "leçon")}</dd>
            </div>
            <div className="rounded-xl bg-muted/60 p-4">
              <dt className="text-sm text-muted-foreground">Temps de lecture estimé</dt>
              <dd className="mt-1 font-display text-2xl font-bold">{formatDuration(remainingMinutes)}</dd>
            </div>
            <div className="rounded-xl bg-accent p-4 text-accent-foreground">
              <dt className="text-sm">Vous pourriez finir vers le</dt>
              <dd className="mt-1 font-display text-2xl font-bold">{finish}</dd>
            </div>
          </dl>
        )}
      </Section>
    </div>
  );
}
