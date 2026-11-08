import { CheckCircle2, ChevronRight, Circle, CircleDot } from "lucide-react";
import Link from "next/link";
import type { FormationOutline, LessonProgress } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CourseOutline({
  outline, progress, currentSlug, currentModuleId,
}: { outline: FormationOutline; progress: Map<string, LessonProgress>; currentSlug: string; currentModuleId?: string }) {
  return (
    <nav aria-label="Sommaire de la formation" className="p-3">
      <p className="px-2 py-2 font-display font-bold">{outline.title}</p>
      {outline.modules.map((m, i) => {
        const lessons = m.chapters.flatMap((c) => c.lessons);
        const done = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
        return (
          <details key={m.id} open={m.id === currentModuleId} className="group border-t py-1">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-2 text-sm font-bold transition-colors hover:bg-accent [&::-webkit-details-marker]:hidden">
              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
              <span className="min-w-0 flex-1"><span className="text-primary">{i + 1}.</span> {m.title}</span>
              <span className={cn("shrink-0 rounded-full px-2 text-xs", done === lessons.length && lessons.length > 0 ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                {done}/{lessons.length}
              </span>
            </summary>
            {m.chapters.map((c) => (
              <div key={c.id} className="mb-2">
                <p className="px-2 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{c.title}</p>
                <ul>
                  {c.lessons.map((l) => {
                    const status = progress.get(l.id)?.status;
                    const current = l.slug === currentSlug;
                    const Icon = status === "completed" ? CheckCircle2 : status ? CircleDot : Circle;
                    return (
                      <li key={l.id}>
                        <Link
                          prefetch={false} href={`/apprendre/${l.slug}`}
                          aria-current={current ? "page" : undefined}
                          className={cn(
                            "flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                            current ? "bg-primary font-bold text-primary-foreground" : "hover:bg-accent",
                          )}
                        >
                          <Icon aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0", !current && status === "completed" && "text-success")} />
                          <span>{l.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </details>
        );
      })}
    </nav>
  );
}
