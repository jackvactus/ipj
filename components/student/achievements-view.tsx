import { Check, Sparkles, Star, Trophy } from "lucide-react";
import { Section } from "@/components/app/page-header";
import { BadgeMedal } from "@/components/student/badge-medal";
import { PageBanner } from "@/components/student/page-banner";
import { Progress } from "@/components/ui/progress";
import { LEVELS, XP_RULES, type BadgeFamily, type BadgeState } from "@/lib/gamification";
import type { StudentSummary } from "@/lib/student";
import { cn } from "@/lib/utils";

const FAMILIES: BadgeFamily[] = ["Leçons", "Modules", "Régularité", "Évaluations", "Pratique"];

const POINTS = [
  { label: "Une leçon terminée", value: XP_RULES.lesson },
  { label: "Un module terminé", value: XP_RULES.module },
  { label: "Un exercice réalisé", value: XP_RULES.exercise },
  { label: "Une évaluation passée", value: XP_RULES.attempt },
  { label: "Une évaluation réussie", value: XP_RULES.attempt + XP_RULES.passed },
  { label: "L'attestation", value: XP_RULES.certificate },
];

function BadgeCard({ badge, index }: { badge: BadgeState; index: number }) {
  return (
    <li className={cn("stagger lift-card flex items-start gap-3 p-4", !badge.earned && "bg-card/60")} style={{ "--i": index } as React.CSSProperties}>
      <BadgeMedal badge={badge} />
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug">{badge.title}</p>
        <p className="text-sm text-muted-foreground">{badge.description}</p>
        {badge.earned ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-bold text-success"><Check aria-hidden className="h-4 w-4" /> Obtenu</p>
        ) : (
          <div className="mt-2 flex items-center gap-2">
            <Progress value={badge.percent} aria-label={`Progression : ${badge.percent} %`} className="h-1.5" />
            <span className="shrink-0 text-xs font-bold text-muted-foreground">{badge.value}/{badge.target}</span>
          </div>
        )}
      </div>
    </li>
  );
}

export function AchievementsView({ summary }: { summary: StudentSummary }) {
  const { level, badges } = summary;
  const earned = badges.filter((b) => b.earned).length;

  return (
    <>
      <PageBanner
        eyebrow="Ma progression"
        title="Vos succès"
        description="Chaque effort compte : vos points et vos récompenses sont calculés à partir de votre activité réelle."
        photo="cubes-lumineux"
        position="50% 42%"
        stats={[
          { icon: Sparkles, label: `niveau ${level.rank}`, value: level.title },
          { icon: Star, label: "gagnés", value: `${level.xp} points` },
          { icon: Trophy, label: "obtenus", value: `${earned} / ${badges.length} succès` },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Section title="Les niveaux" description={level.nextTitle ? `Encore ${level.toNext} points pour devenir « ${level.nextTitle} ».` : "Vous avez atteint le plus haut niveau."}>
          <ol className="space-y-2">
            {LEVELS.map((step, index) => {
              const reached = level.rank > index;
              const current = level.rank === index + 1;
              return (
                <li
                  key={step.title}
                  aria-current={current ? "step" : undefined}
                  className={cn("flex items-center gap-3 rounded-xl p-2.5", current && "bg-accent text-accent-foreground")}
                >
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full font-display font-bold", reached ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 font-bold">{step.title}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">{step.xp} pts</span>
                </li>
              );
            })}
          </ol>
        </Section>
        <Section title="Comment gagner des points">
          <ul className="divide-y">
            {POINTS.map((rule) => (
              <li key={rule.label} className="flex items-center justify-between gap-3 py-2.5">
                <span>{rule.label}</span>
                <span className="shrink-0 rounded-full bg-highlight/10 px-2.5 py-0.5 text-sm font-bold text-highlight">+{rule.value}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {FAMILIES.map((family) => {
        const items = badges.filter((b) => b.family === family);
        return (
          <section key={family} className="mt-7">
            <h2 className="mb-3 text-xl font-bold">{family}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((badge, index) => <BadgeCard key={badge.id} badge={badge} index={index} />)}
            </ul>
          </section>
        );
      })}
    </>
  );
}
