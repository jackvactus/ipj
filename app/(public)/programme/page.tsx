import { ArrowRight, BookOpen, Check, ClipboardCheck, Clock, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { formatDuration, plural } from "@/lib/format";
import { getPublicProgram, moduleStats, programStats } from "@/lib/public-program";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Programme",
  description: "Le programme détaillé de la formation : modules, chapitres, leçons et compétences visées.",
};

export default async function ProgramPage() {
  const program = await getPublicProgram();
  if (!program) {
    return <p className="container py-16">Le programme sera bientôt disponible.</p>;
  }
  const stats = programStats(program);

  return (
    <>
      <section className="soft-texture border-b">
        <div className="container py-14">
          <p className="eyebrow">Programme</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Le programme de la formation</h1>
          <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{program.description}</p>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
            {[
              { icon: BookOpen, label: `${plural(stats.modules, "module")}, ${plural(stats.lessons, "leçon")}` },
              { icon: Clock, label: `${formatDuration(stats.minutes)} de cours` },
              { icon: PenLine, label: plural(stats.exercises, "exercice") },
              { icon: ClipboardCheck, label: `${stats.assessments} QCM et évaluations` },
            ].map((item) => (
              <li key={item.label} className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2">
                <item.icon aria-hidden className="h-4 w-4 text-primary" /> {item.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="container max-w-5xl space-y-6 py-12">
        {program.modules.map((m, i) => {
          const moduleInfo = moduleStats(m);
          return (
            <Reveal as="section" key={m.slug} className="surface scroll-mt-24 overflow-hidden">
              <div id={m.slug} className="grid md:grid-cols-[17rem_minmax(0,1fr)]">
                <div className="relative min-h-44 bg-muted">
                  <Photo name={m.cover_image} alt="" sizes="(min-width: 768px) 17rem, 100vw" />
                  <span className="absolute left-3 top-3 rounded-lg bg-ink/85 px-3 py-1 font-bold text-ink-foreground backdrop-blur">Module {i + 1}</span>
                </div>
                <div className="p-5 sm:p-7">
                  <h2 className="text-2xl font-bold">{m.title}</h2>
                  <p className="mt-2 text-muted-foreground">{m.description}</p>
                  <p className="mt-2 flex flex-wrap gap-x-4 text-sm font-bold text-muted-foreground">
                    <span>{plural(moduleInfo.lessons, "leçon")}</span>
                    <span>{formatDuration(moduleInfo.minutes)}</span>
                  </p>

                  <details className="group mt-4">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg border px-3 py-2 font-bold transition-colors hover:bg-accent [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Voir le détail</span>
                      <span className="hidden group-open:inline">Masquer le détail</span>
                    </summary>
                    <div className="mt-4 grid gap-6 lg:grid-cols-2">
                      <div>
                        <h3 className="font-sans font-bold">Compétences visées</h3>
                        <ul className="mt-2 space-y-1.5">
                          {m.objectives.map((o) => (
                            <li key={o} className="flex items-start gap-2">
                              <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-success" /> {o}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        {m.chapters.map((c) => (
                          <div key={c.title} className="mb-3">
                            <h3 className="font-sans font-bold">{c.title}</h3>
                            <ul className="mt-1 list-inside list-disc text-muted-foreground">
                              {c.lessons.map((l) => <li key={l.title}>{l.title}</li>)}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </details>
                </div>
              </div>
            </Reveal>
          );
        })}

        <div className="pt-6 text-center">
          <Button asChild size="lg"><Link href="/inscription">Commencer la formation <ArrowRight aria-hidden className="ml-2 h-5 w-5" /></Link></Button>
        </div>
      </div>
    </>
  );
}
