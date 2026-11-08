import Link from "next/link";
import type { Formation } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Choix de la formation, affiché seulement quand il y en a plusieurs. */
export function FormationSwitcher({
  formations, current, path,
}: { formations: Formation[]; current: string; path: string }) {
  if (formations.length < 2) return null;
  return (
    <nav aria-label="Choix de la formation" className="mb-6 flex flex-wrap gap-2">
      {formations.map((f) => (
        <Link
          key={f.id}
          href={`${path}?formation=${f.slug}`}
          aria-current={f.slug === current ? "page" : undefined}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm font-bold transition-colors",
            f.slug === current ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
          )}
        >
          {f.title}
        </Link>
      ))}
    </nav>
  );
}
