import { Fragment } from "react";
import { MOTTO } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Une ligne de la devise : les mots séparés par des points dorés, comme sur le logo. */
function MottoLine({ words, lang, className, dotClassName }: { words: readonly string[]; lang?: string; className?: string; dotClassName?: string }) {
  return (
    <span lang={lang} className={cn("flex flex-wrap items-center gap-y-0.5", className)}>
      {words.map((word, i) => (
        <Fragment key={word}>
          {i > 0 && <span aria-hidden className={cn("h-1 w-1 shrink-0 rounded-full bg-highlight", dotClassName)} />}
          <span>{word}</span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * Devise GNOSIS en deux lignes : « Learn · Grow · Succeed », puis son pendant
 * français « Savoir · Compétences · Réussite ». Le ton « clair » sert sur fond
 * d'encre ; la taille « lg » sert de titre de section.
 */
export function Motto({ tone = "couleur", size = "sm", className }: { tone?: "couleur" | "clair"; size?: "sm" | "lg"; className?: string }) {
  const clair = tone === "clair";
  const lg = size === "lg";
  return (
    <p className={cn("flex flex-col", lg ? "gap-2.5" : "gap-1", className)}>
      <MottoLine
        words={MOTTO.pillars.map((p) => p.en)}
        lang="en"
        className={cn(
          "font-display font-extrabold italic",
          lg ? "gap-x-2 text-[1.4rem] min-[360px]:gap-x-2.5 min-[360px]:text-[1.65rem] min-[400px]:gap-x-3 min-[400px]:text-3xl sm:gap-x-4 sm:text-4xl lg:text-[2.75rem] lg:leading-tight" : "gap-x-2 text-base font-bold tracking-wide",
          clair ? "text-white" : "text-primary",
        )}
        dotClassName={lg ? "h-2 w-2 sm:h-2.5 sm:w-2.5" : undefined}
      />
      <MottoLine
        words={MOTTO.pillars.map((p) => p.fr)}
        className={cn(
          "font-semibold uppercase",
          lg ? "gap-x-2.5 text-xs tracking-[0.22em] sm:text-sm" : "gap-x-2 text-[0.7rem] tracking-[0.16em]",
          clair ? "text-ink-foreground/70" : "text-muted-foreground",
        )}
        dotClassName={lg ? "h-1.5 w-1.5" : undefined}
      />
    </p>
  );
}
