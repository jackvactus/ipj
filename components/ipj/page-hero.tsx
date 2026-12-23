import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { CircuitLines } from "@/components/circuit-lines";
import { Kente } from "@/components/erp/kente";
import { SiteVisual } from "@/components/ipj/site-visual";
import type { SitePhoto } from "@/lib/site-content";
import { cn } from "@/lib/utils";

/**
 * En-tête des pages du site : fil d'Ariane, titre et photo de l'emplacement,
 * sur la bande d'encre bleue de l'IPJ avec ses circuits animés.
 */
export function PageHero({
  eyebrow, title, text, crumbs = [], slot, photos, children, className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  slot: string;
  photos: Record<string, SitePhoto[]>;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative isolate overflow-hidden bg-ink text-ink-foreground", className)}>
      <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-60" />
      <span aria-hidden className="aurora -left-24 -top-24 h-80 w-80 bg-primary/50" />
      <span aria-hidden className="aurora -bottom-32 left-1/3 h-72 w-72 bg-highlight/25 [animation-delay:-8s]" />
      <CircuitLines className="absolute -left-10 bottom-0 -z-10 hidden h-64 w-[34rem] text-highlight lg:block" />
      <div className="container grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div className="animate-fade-up">
          {crumbs.length > 0 && (
            <nav aria-label="Fil d’Ariane" className="mb-5">
              <ol className="flex flex-wrap items-center gap-1 text-xs font-semibold text-ink-foreground/60">
                <li><Link href="/" className="hover:text-ink-foreground">Accueil</Link></li>
                {crumbs.map((c) => (
                  <li key={c.href} className="flex items-center gap-1">
                    <ChevronRight aria-hidden className="h-3.5 w-3.5" />
                    <Link href={c.href} className="hover:text-ink-foreground">{c.label}</Link>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-highlight">{eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] [font-stretch:108%] sm:text-5xl">{title}</h1>
          {text && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-foreground/80">{text}</p>}
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
        </div>
        <div className="relative hidden aspect-[4/3] lg:block">
          <div aria-hidden className="absolute -inset-3 rotate-2 rounded-[2rem] border border-highlight/30" />
          <div className="ken-burns relative h-full overflow-hidden rounded-[1.75rem] shadow-lift ring-1 ring-white/10">
            <SiteVisual slot={slot} photos={photos} decorative priority sizes="(min-width: 1024px) 40vw, 1px" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-tr from-ink/50 via-transparent to-transparent" />
          </div>
        </div>
      </div>
      <Kente seed={`page-${slot}`} height={6} />
    </section>
  );
}

/** Titre de section : surtitre doré, titre, chapeau. */
export function SectionTitle({ eyebrow, title, text, center = false, className, id }: {
  eyebrow?: string; title: React.ReactNode; text?: React.ReactNode; center?: boolean; className?: string; id?: string;
}) {
  return (
    <div className={cn("max-w-3xl", center && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className={cn("flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary", center && "justify-center")}>
          <span aria-hidden className="h-0.5 w-6 rounded-full bg-highlight" />{eyebrow}
        </p>
      )}
      <h2 id={id} className="mt-3 font-display text-3xl font-extrabold leading-tight [font-stretch:106%] sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{text}</p>}
    </div>
  );
}
