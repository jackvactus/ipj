/* eslint-disable @next/next/no-img-element -- emblème statique, dimensions connues : pas besoin de l'optimiseur */
import { cn } from "@/lib/utils";

/**
 * Logo de l'Institut Polytechnique Jameson : l'engrenage traversé de circuits,
 * blanc sur le bleu de l'IPJ. Les images sont produites par npm run brand:build
 * à partir de public/ipj/images.png.
 *
 * « couleur » : tuile bleue, pour les fonds clairs. « clair » : emblème blanc, pour les bandes d'encre.
 */
export function LogoMark({ className, tone = "couleur", title }: { className?: string; tone?: "couleur" | "clair"; title?: string }) {
  return tone === "clair" ? (
    <img src="/ipj/embleme-blanc.png" width={279} height={214} alt={title ?? ""} aria-hidden={title ? undefined : true} className={cn("h-10 w-auto select-none", className)} draggable={false} />
  ) : (
    <img src="/ipj/icone.png" width={256} height={256} alt={title ?? ""} aria-hidden={title ? undefined : true} className={cn("h-10 w-auto select-none rounded-[22%] shadow-sm", className)} draggable={false} />
  );
}

/** Le nom de l'Institut, en texte : net à toutes les tailles et lisible par les moteurs de recherche. */
export function LogoWord({ className, tone = "couleur" }: { className?: string; tone?: "couleur" | "clair" }) {
  return (
    <span aria-hidden className={cn("inline-flex h-6 items-center whitespace-nowrap font-display font-extrabold leading-none tracking-tight [font-size:1em]", tone === "clair" ? "text-white" : "logo-ink-text text-[#085e90]", className)}>
      <span className="text-[1.15em]">IPJ</span>
    </span>
  );
}

/** Emblème et nom de l'Institut sur deux lignes, avec la devise « Former pour l'industrie ». */
export function Logo({ className, tone = "couleur", tagline = true }: { className?: string; tone?: "couleur" | "clair"; tagline?: boolean }) {
  const clair = tone === "clair";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} aria-label="IPJ, Institut Polytechnique Jameson" role="img">
      <LogoMark tone={tone} className={cn("w-auto shrink-0", clair ? "h-[2.5em]" : "h-[2.7em]")} />
      <span className="flex flex-col justify-center gap-[0.2em] leading-none">
        <span className={cn("whitespace-nowrap text-[0.6em] font-bold uppercase tracking-[0.16em]", clair ? "text-white/80" : "logo-ink-text text-[#063a5c]/80")}>
          Institut Polytechnique
        </span>
        <span className={cn("whitespace-nowrap font-display text-[1.4em] font-extrabold tracking-tight", clair ? "text-white" : "logo-ink-text text-[#085e90]")}>
          Jameson<span className={clair ? "text-highlight" : "text-[#e9a93a]"}>.</span>
        </span>
        {tagline && (
          <span className={cn("whitespace-nowrap text-[0.47em] font-semibold uppercase tracking-[0.26em]", clair ? "text-white/60" : "logo-ink-text text-[#063a5c]/60")}>
            Former pour l’industrie
          </span>
        )}
      </span>
    </span>
  );
}
