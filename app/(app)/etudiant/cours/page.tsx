import { BookOpen, CheckCircle2, Circle, CircleDot, ClipboardCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormationSwitcher } from "@/components/app/formation-switcher";
import { EmptyState } from "@/components/app/page-header";
import { ModuleStateBadge } from "@/components/course/module-state";
import { PageBanner } from "@/components/student/page-banner";
import { Photo } from "@/components/ui/photo";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth";
import { getFormations, getOutline, getProgressMap, moduleProgress } from "@/lib/course";
import { rows } from "@/lib/errors";
import { formatDuration, plural } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Assessment } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mes cours" };

const FILTERS = [
  { value: "tous", label: "Tous" },
  { value: "started", label: "En cours" },
  { value: "todo", label: "À commencer" },
  { value: "done", label: "Terminés" },
];

export default async function CoursesPage(props: { searchParams: Promise<{ formation?: string; etat?: string }> }) {
  const { formation: slug, etat = "tous" } = await props.searchParams;
  const profile = await requireUser();
  const [formations, outline, progress] = await Promise.all([getFormations(), getOutline(false, slug), getProgressMap(profile.id)]);
  if (!outline) {
    return <EmptyState icon={BookOpen} title="La formation n'est pas encore disponible">Revenez bientôt : les cours sont en préparation.</EmptyState>;
  }

  const assessments = rows<Pick<Assessment, "id" | "module_id" | "kind" | "title">>(
    await (await createClient()).from("assessments")
      .select("id, module_id, kind, title")
      .eq("formation_id", outline.id)
      .eq("is_published", true)
      .neq("kind", "lesson_check")
      .order("position"),
  );
  // Le premier module non terminé est déplié : c'est là que l'étudiant travaille.
  const current = outline.modules.find((m) => moduleProgress(m, progress).state !== "done")?.id;
  const states = outline.modules.map((m) => moduleProgress(m, progress));
  const count = (value: string) => (value === "tous" ? states.length : states.filter((s) => s.state === value).length);
  const lessonsDone = states.reduce((sum, s) => sum + s.done, 0);
  const lessonsTotal = states.reduce((sum, s) => sum + s.total, 0);
  const minutes = states.reduce((sum, s) => sum + s.minutes, 0);
  const query = (value: string) => {
    const params = new URLSearchParams();
    if (slug) params.set("formation", slug);
    if (value !== "tous") params.set("etat", value);
    const text = params.toString();
    return text ? `/etudiant/cours?${text}` : "/etudiant/cours";
  };

  return (
    <>
      <PageBanner
        eyebrow="Apprendre"
        title={outline.title}
        description={outline.description ?? undefined}
        photo="bureau-notes"
        position="50% 42%"
        stats={[
          { icon: BookOpen, label: "terminées", value: `${lessonsDone} / ${lessonsTotal} leçons` },
          { icon: Clock, label: "de cours au total", value: formatDuration(minutes) },
        ]}
      />
      <FormationSwitcher formations={formations} current={outline.slug} path="/etudiant/cours" />
      <nav aria-label="Filtrer les modules" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={query(filter.value)}
            scroll={false}
            aria-current={etat === filter.value ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-bold transition-colors",
              etat === filter.value ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            {filter.label} <span className="opacity-70">{count(filter.value)}</span>
          </Link>
        ))}
      </nav>
      <div className="space-y-6">
        {count(etat) === 0 && <EmptyState icon={BookOpen} title="Aucun module dans cette catégorie" />}
        {outline.modules.map((m, i) => {
          const p = moduleProgress(m, progress);
          if (etat !== "tous" && p.state !== etat) return null;
          const lessonCount = p.total;
          const links = assessments.filter((a) => a.module_id === m.id);
          return (
            <section key={m.id} id={m.slug} aria-labelledby={`m-${m.id}`} className="stagger lift-card scroll-mt-24 overflow-hidden" style={{ "--i": Math.min(i, 6) } as React.CSSProperties}>
              <div className="grid md:grid-cols-[15rem_minmax(0,1fr)]">
                <div className="photo-zoom relative min-h-40 overflow-hidden bg-muted">
                  <Photo name={m.cover_image} alt="" sizes="(min-width: 768px) 15rem, 100vw" />
                </div>
                <div className="min-w-0 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-primary">Module {i + 1}</p>
                    <ModuleStateBadge state={p.state} />
                  </div>
                  <h2 id={`m-${m.id}`} className="mt-1 text-2xl font-bold">{m.title}</h2>
                  <p className="mt-1 text-muted-foreground">{m.description}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={p.percent} aria-label={`Progression : ${p.percent} %`} className="h-2 max-w-xs" />
                    <span className="text-sm font-bold">{p.done}/{p.total}</span>
                    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Clock aria-hidden className="h-3.5 w-3.5" /> {formatDuration(p.minutes)}</span>
                  </div>
                </div>
              </div>

              <details open={m.id === current} className="group border-t">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 font-bold transition-colors hover:bg-accent/50 sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span>{plural(lessonCount, "leçon")}</span>
                  <span className="text-sm text-primary group-open:hidden">Afficher</span>
                  <span className="hidden text-sm text-primary group-open:inline">Masquer</span>
                </summary>
                <div className="px-5 pb-5 sm:px-6">
                  {m.chapters.map((c) => (
                    <div key={c.id} className="mt-3">
                      <h3 className="text-lg font-bold">{c.title}</h3>
                      <ul className="mt-1">
                        {c.lessons.map((l) => {
                          const status = progress.get(l.id)?.status;
                          const Icon = status === "completed" ? CheckCircle2 : status ? CircleDot : Circle;
                          return (
                            <li key={l.id}>
                              <Link prefetch={false} href={`/apprendre/${l.slug}`} className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent">
                                <Icon aria-hidden className={status === "completed" ? "h-5 w-5 shrink-0 text-success" : status ? "h-5 w-5 shrink-0 text-primary" : "h-5 w-5 shrink-0 text-muted-foreground"} />
                                <span className="min-w-0 flex-1">{l.title}</span>
                                <span className="shrink-0 text-sm text-muted-foreground">{l.duration_minutes} min</span>
                                <span className="sr-only">
                                  {status === "completed" ? "Terminée" : status ? "En cours" : "À faire"}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                  {links.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                      {links.map((a) => (
                        <li key={a.id}>
                          <Link prefetch={false} href={`/evaluation/${a.id}`} className="inline-flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm font-bold transition-colors hover:bg-accent">
                            <ClipboardCheck aria-hidden className="h-4 w-4 text-primary" />
                            {a.kind === "quiz" ? "QCM d'entraînement" : "Évaluation du module"}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            </section>
          );
        })}
      </div>
    </>
  );
}
