import type { LucideIcon } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import type { PhotoKey } from "@/lib/content/photos";
import { cn } from "@/lib/utils";

export type BannerStat = { icon: LucideIcon; label: string; value: React.ReactNode };

/** En-tête illustré des pages de l'espace étudiant. */
export function PageBanner({
  eyebrow, title, description, photo, position, stats, actions, className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  photo: PhotoKey;
  position?: string;
  stats?: BannerStat[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("no-print relative isolate mb-6 overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-lift", className)}>
      <span aria-hidden className="aurora -left-16 -top-20 h-64 w-64 bg-primary/50" />
      <span aria-hidden className="aurora -bottom-24 left-1/3 h-56 w-56 bg-highlight/25 [animation-delay:-6s]" />
      <div className="photo-fade relative h-40 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[58%]">
        <Photo name={photo} alt="" sizes="(min-width: 1024px) 40rem, 100vw" position={position} />
      </div>
      <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-ink/70 to-transparent to-60% md:block" />
      <div className="relative -mt-6 p-6 pt-0 sm:p-8 sm:pt-0 md:mt-0 md:min-h-[14.5rem] md:pt-8">
        {eyebrow && <p className="eyebrow text-highlight">{eyebrow}</p>}
        <h1 className="mt-1 max-w-xl text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-ink-foreground/75">{description}</p>}
        {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
        {stats && stats.length > 0 && (
          <dl className="mt-5 flex flex-wrap gap-2.5">
            {stats.map((stat, index) => (
              <div key={stat.label} className="stagger sidebar-card flex items-center gap-2.5 px-3 py-2" style={{ "--i": index } as React.CSSProperties}>
                <stat.icon aria-hidden className="h-4 w-4 shrink-0 text-highlight" />
                <div className="flex flex-col-reverse leading-tight">
                  <dt className="text-xs text-ink-foreground/70">{stat.label}</dt>
                  <dd className="font-display font-bold">{stat.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
