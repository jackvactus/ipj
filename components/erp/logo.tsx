import { useId } from "react";
import { LOGO } from "@/components/erp/logo-paths";
import { cn } from "@/lib/utils";

/**
 * Logo GNOSIS vectoriel, tracé d'après le fichier fourni. « couleur » sur fond
 * clair (dégradé marine → bleu roi, or) devient blanc et or en thème sombre ;
 * « clair » est toujours blanc et or, pour les bandes d'encre.
 */
export function LogoMark({ className, tone = "couleur", title }: { className?: string; tone?: "couleur" | "clair"; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox={`0 0 ${LOGO.mark.width} ${LOGO.mark.height}`} className={cn("h-10 w-auto", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`n${id}`} x1="0" y1="1" x2="1" y2="0"><stop offset=".35" stopColor="#01204f" /><stop offset="1" stopColor="#0a55ad" /></linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#dd9a2a" /><stop offset="1" stopColor="#f6bf4c" /></linearGradient>
      </defs>
      <path fill={tone === "clair" ? "#ffffff" : `url(#n${id})`} className={tone === "couleur" ? "logo-ink" : undefined} fillRule="evenodd" d={LOGO.mark.navy} />
      <path fill={`url(#g${id})`} fillRule="evenodd" d={LOGO.mark.gold} />
    </svg>
  );
}

export function LogoWord({ className, tone = "couleur" }: { className?: string; tone?: "couleur" | "clair" }) {
  return (
    <svg viewBox={`0 0 ${LOGO.word.width} ${LOGO.word.height}`} className={cn("h-6 w-auto", className)} aria-hidden>
      <path fill={tone === "clair" ? "#ffffff" : "#01204f"} className={tone === "couleur" ? "logo-ink" : undefined} fillRule="evenodd" d={LOGO.word.navy} />
    </svg>
  );
}

/** Symbole et mot, avec la signature « Smart School ERP ». */
export function Logo({ className, tone = "couleur", tagline = true }: { className?: string; tone?: "couleur" | "clair"; tagline?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} aria-label="GNOSIS, Smart School ERP" role="img">
      <LogoMark tone={tone} className="h-[2.6em] w-auto shrink-0" />
      <span className="flex flex-col justify-center gap-[0.28em]">
        <LogoWord tone={tone} className="h-[1.05em] w-auto" />
        {tagline && (
          <span className={cn("whitespace-nowrap text-[0.5em] font-semibold uppercase leading-none tracking-[0.32em]", tone === "clair" ? "text-white/70" : "logo-ink-text text-[#01204f]/70")}>
            Smart School ERP
          </span>
        )}
      </span>
    </span>
  );
}
