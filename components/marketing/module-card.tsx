import { BookOpen, Clock } from "lucide-react";
import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { formatDuration, plural } from "@/lib/format";
import { moduleStats, type PublicModule } from "@/lib/public-program";

/** Carte d'un module, avec sa photo de couverture. */
export function ModuleCard({ module: m, number }: { module: PublicModule; number: number }) {
  const stats = moduleStats(m);
  return (
    <Link href={`/programme#${m.slug}`} className="surface surface-hover group flex h-full flex-col overflow-hidden">
      <div className="photo-zoom relative aspect-[16/10] overflow-hidden bg-muted">
        <Photo name={m.cover_image} alt="" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        <span className="absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-xl bg-ink/85 font-display text-lg font-extrabold text-ink-foreground backdrop-blur">
          {number}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold leading-snug">{m.title}</h3>
        <p className="mt-2 line-clamp-3 text-[0.95rem] text-muted-foreground">{m.description}</p>
        <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><BookOpen aria-hidden className="h-4 w-4 text-primary" /> {plural(stats.lessons, "leçon")}</span>
          <span className="inline-flex items-center gap-1.5"><Clock aria-hidden className="h-4 w-4 text-primary" /> {formatDuration(stats.minutes)}</span>
        </p>
      </div>
    </Link>
  );
}
