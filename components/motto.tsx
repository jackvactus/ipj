import { MOTTO } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Devise de l'IPJ en deux lignes : « Former pour l'industrie », telle qu'inscrite
 * autour de l'emblème, puis la promesse « Plus qu'un diplôme : un métier ».
 * Le ton « clair » sert sur fond d'encre ; la taille « lg » sert de titre de section.
 */
export function Motto({ tone = "couleur", size = "sm", className }: { tone?: "couleur" | "clair"; size?: "sm" | "lg"; className?: string }) {
  const clair = tone === "clair";
  const lg = size === "lg";
  return (
    <p className={cn("flex flex-col", lg ? "gap-2.5" : "gap-1", className)}>
      <span
        className={cn(
          "font-display font-extrabold italic",
          lg ? "text-[1.6rem] min-[400px]:text-3xl sm:text-4xl lg:text-[2.75rem] lg:leading-tight" : "text-base font-bold tracking-wide",
          clair ? "text-white" : "text-primary",
        )}
      >
        {MOTTO.main}
      </span>
      <span
        className={cn(
          "flex items-center gap-2 font-semibold uppercase",
          lg ? "text-xs tracking-[0.22em] sm:text-sm" : "text-[0.7rem] tracking-[0.16em]",
          clair ? "text-ink-foreground/70" : "text-muted-foreground",
        )}
      >
        <span aria-hidden className={cn("shrink-0 rounded-full bg-highlight", lg ? "h-1.5 w-1.5" : "h-1 w-1")} />
        {MOTTO.promise}
      </span>
    </p>
  );
}
