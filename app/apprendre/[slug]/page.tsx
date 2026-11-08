import {
  AlertTriangle, BookMarked, CheckCircle2, ClipboardCheck, Clock, Download, ExternalLink, FileText, Lightbulb, ListChecks, Paperclip, Sparkles, Target,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseOutline } from "@/components/course/course-outline";
import { ExerciseCard } from "@/components/course/exercise-card";
import { LessonCheck } from "@/components/course/lesson-check";
import { LessonFooter } from "@/components/course/lesson-footer";
import { LessonToc } from "@/components/course/lesson-toc";
import { LessonTools } from "@/components/course/lesson-tools";
import { LessonTracker } from "@/components/course/lesson-tracker";
import { Markdown } from "@/components/course/markdown";
import { ReaderShell } from "@/components/course/reader-shell";
import { Badge } from "@/components/ui/badge";
import { Photo } from "@/components/ui/photo";
import { requireUser } from "@/lib/auth";
import { flattenLessons, getOutline, getProgressMap, moduleLessons } from "@/lib/course";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { parseSourcePages, pickSupport } from "@/lib/supports";
import type { Exercise, Lesson, Resource } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

type LessonRow = Lesson & { chapters: { modules: { formations: { slug: string } } } };

export async function generateMetadata(props: Params): Promise<Metadata> {
  const params = await props.params;
  const { data } = await (await createClient()).from("lessons").select("title").eq("slug", params.slug).maybeSingle();
  return { title: data?.title ?? "Leçon" };
}

export default async function LessonPage(props: Params) {
  const params = await props.params;
  const profile = await requireUser();
  const supabase = await createClient();

  const { data: lessonData } = await supabase
    .from("lessons")
    .select("*, chapters!inner (modules!inner (formations!inner (slug)))")
    .eq("slug", params.slug)
    .maybeSingle();
  const lesson = lessonData as unknown as LessonRow | null;
  if (!lesson) notFound();

  const [outline, progress] = await Promise.all([
    getOutline(!lesson.is_published, lesson.chapters.modules.formations.slug),
    getProgressMap(profile.id),
  ]);
  if (!outline) notFound();

  const currentModule = outline.modules.find((m) => m.chapters.some((c) => c.id === lesson.chapter_id));
  const chapter = currentModule?.chapters.find((c) => c.id === lesson.chapter_id);
  const moduleNumber = currentModule ? outline.modules.indexOf(currentModule) + 1 : null;
  const lastOfModule = currentModule ? moduleLessons(currentModule).at(-1)?.id === lesson.id : false;

  const [exerciseRows, solutionRows, completionRows, checkRows, resourceRows, supportRows, moduleAssessmentRows] = await Promise.all([
    supabase.from("exercises").select("*").eq("lesson_id", lesson.id).order("position"),
    supabase.from("exercise_solutions").select("exercise_id, correction, exercises!inner (lesson_id)").eq("exercises.lesson_id", lesson.id),
    supabase.from("exercise_completions").select("exercise_id").eq("user_id", profile.id),
    supabase.from("assessments").select("id").eq("lesson_id", lesson.id).eq("kind", "lesson_check").eq("is_published", true).limit(1),
    supabase
      .from("resources")
      .select("*")
      .eq("is_published", true)
      .or(currentModule ? `lesson_id.eq.${lesson.id},module_id.eq.${currentModule.id}` : `lesson_id.eq.${lesson.id}`)
      .order("position"),
    supabase.from("resources").select("id, storage_path, title").eq("is_published", true).eq("is_official_support", true).eq("kind", "pdf"),
    lastOfModule
      ? supabase.from("assessments").select("id, kind").eq("module_id", currentModule!.id).eq("is_published", true).neq("kind", "lesson_check").order("position")
      : Promise.resolve({ data: [], error: null }),
  ]);

  const exercises = rows<Exercise>(exerciseRows);
  const completions = new Set(rows<{ exercise_id: string }>(completionRows).map((r) => r.exercise_id));
  // Un gestionnaire de contenu lit toutes les corrections : on ne les affiche
  // ici qu'après réalisation, comme pour tout étudiant.
  const solutions = new Map(
    rows<{ exercise_id: string; correction: string }>(solutionRows)
      .filter((r) => completions.has(r.exercise_id))
      .map((r) => [r.exercise_id, r.correction]),
  );
  const check = rows<{ id: string }>(checkRows)[0] ?? null;
  const resources = rows<Resource>(resourceRows);
  const source = parseSourcePages(lesson.source_pages);
  const support = source ? pickSupport(rows<{ id: string; storage_path: string | null; title: string }>(supportRows), source.key) : null;
  const moduleAssessments = rows<{ id: string; kind: string }>(moduleAssessmentRows);

  // Liens temporaires des documents associés : le stockage reste privé.
  const paths = resources.filter((r) => r.storage_path && r.kind !== "pdf").map((r) => r.storage_path as string);
  const { data: signed } = paths.length ? await supabase.storage.from("resources").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path as string, s.signedUrl]));

  const lessons = flattenLessons(outline);
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;

  const done = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
  const percent = lessons.length ? Math.round((100 * done) / lessons.length) : 0;
  const state = progress.get(lesson.id);
  const completed = state?.status === "completed";
  const hasEssentials = lesson.definitions.length > 0 || !!lesson.examples || !!lesson.pitfalls;

  return (
    <ReaderShell
      percent={percent}
      sidebar={<CourseOutline outline={outline} progress={progress} currentSlug={lesson.slug} currentModuleId={currentModule?.id} />}
    >
      <LessonTracker
        key={lesson.id}
        userId={profile.id}
        lessonId={lesson.id}
        initialRatio={state?.scroll_ratio ?? 0}
        initialSeconds={state?.time_spent_seconds ?? 0}
        restore={!completed}
      />
      <div className="mx-auto flex max-w-[66rem] justify-center gap-6">
      <main id="contenu" className="w-full min-w-0 max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="ink-texture relative overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-lift">
          {currentModule?.cover_image && (
            <div className="absolute inset-0 opacity-30">
              <Photo name={currentModule.cover_image} alt="" priority sizes="(min-width: 1024px) 760px, 100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
            </div>
          )}
          <div className="relative px-5 py-8 sm:px-8 sm:py-10">
            {currentModule && (
              <p className="text-sm font-bold text-highlight">
                Module {moduleNumber} · {chapter?.title}
              </p>
            )}
            <h1 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">{lesson.title}</h1>
            {lesson.summary && <p className="mt-3 text-lg text-ink-foreground/85">{lesson.summary}</p>}
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-foreground/80">
              <span className="inline-flex items-center gap-1"><Clock aria-hidden className="h-4 w-4" /> {lesson.duration_minutes} min</span>
              {lesson.source_pages && (
                support && source ? (
                  <Link href={`/etudiant/ressources/${support.id}?page=${source.pdfPage}`} className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                    <FileText aria-hidden className="h-4 w-4" /> {source.label}, p. {source.pages}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <FileText aria-hidden className="h-4 w-4" /> {source ? `${source.label}, p. ${source.pages}` : `Support PDF, p. ${lesson.source_pages}`}
                  </span>
                )
              )}
              {completed && <Badge className="bg-success text-success-foreground hover:bg-success">Terminée</Badge>}
            </p>
          </div>
        </header>

        <LessonTools userId={profile.id} lesson={{ slug: lesson.slug, title: lesson.title, module: currentModule?.title ?? null }} />

        {lesson.objectives.length > 0 && (
          <section aria-label="Objectifs" className="mt-6 rounded-2xl bg-accent/60 p-5">
            <h2 className="flex items-center gap-2 font-sans font-bold"><Target aria-hidden className="h-4 w-4 text-primary" /> Objectifs de la leçon</h2>
            <ul className="mt-2 space-y-1">
              {lesson.objectives.map((o) => (
                <li key={o} className="flex items-start gap-2">
                  <CheckCircle2 aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" /> {o}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div id="lecon"><Markdown source={lesson.body} className="mt-8" /></div>

        {hasEssentials && (
          <section aria-labelledby="essentiel" className="mt-12">
            <h2 id="essentiel" className="flex items-center gap-2 text-2xl font-bold"><Sparkles aria-hidden className="h-6 w-6 text-highlight" /> Pour aller à l&apos;essentiel</h2>
            <p className="mt-1 text-sm text-muted-foreground">Complément pédagogique, ajouté au support d&apos;origine.</p>

            {lesson.definitions.length > 0 && (
              <div className="mt-4">
                <h3 className="flex items-center gap-2 text-lg font-bold"><BookMarked aria-hidden className="h-5 w-5 text-primary" /> Les mots à connaître</h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {lesson.definitions.map((d) => (
                    <div key={d.term} className="rounded-xl border bg-card p-4">
                      <dt className="font-bold text-primary">{d.term}</dt>
                      <dd className="mt-1 text-[0.97rem]">{d.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {lesson.examples && (
              <div className="mt-5 rounded-2xl border-l-4 border-primary bg-accent/50 p-5">
                <h3 className="flex items-center gap-2 text-lg font-bold"><Lightbulb aria-hidden className="h-5 w-5 text-primary" /> Un exemple concret</h3>
                <Markdown source={lesson.examples} className="mt-2" />
              </div>
            )}

            {lesson.pitfalls && (
              <div className="mt-5 rounded-2xl border-l-4 border-warning bg-warning/10 p-5">
                <h3 className="flex items-center gap-2 text-lg font-bold"><AlertTriangle aria-hidden className="h-5 w-5 text-warning" /> Les erreurs à éviter</h3>
                <Markdown source={lesson.pitfalls} className="mt-2" />
              </div>
            )}
          </section>
        )}

        {lesson.recap && (
          <section aria-labelledby="recap" className="surface mt-10 border-2 border-primary/30 p-5 sm:p-6">
            <h2 id="recap" className="mb-3 flex items-center gap-2 text-xl font-bold"><ListChecks aria-hidden className="h-5 w-5 text-primary" /> À retenir</h2>
            <Markdown source={lesson.recap} />
          </section>
        )}

        {check && <LessonCheck assessmentId={check.id} />}

        {exercises.length > 0 && (
          <section aria-labelledby="exercices" className="mt-10">
            <h2 id="exercices" className="mb-4 text-2xl font-bold">Exercices</h2>
            <div className="space-y-4">
              {exercises.map((e, i) => (
                <ExerciseCard key={e.id} exercise={e} number={i + 1} initialCorrection={solutions.get(e.id) ?? null} />
              ))}
            </div>
          </section>
        )}

        {resources.length > 0 && (
          <section aria-labelledby="documents" className="mt-10">
            <h2 id="documents" className="mb-3 flex items-center gap-2 text-2xl font-bold"><Paperclip aria-hidden className="h-5 w-5 text-primary" /> Documents associés</h2>
            <ul className="surface divide-y">
              {resources.map((r) => {
                const href = r.kind === "pdf" && r.storage_path ? `/etudiant/ressources/${r.id}` : r.external_url ?? urls.get(r.storage_path ?? "");
                if (!href) return null;
                const external = !href.startsWith("/");
                return (
                  <li key={r.id}>
                    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-accent/50">
                      <span className="min-w-0">
                        <span className="block font-bold">{r.title}</span>
                        {r.description && <span className="block text-sm text-muted-foreground">{r.description}</span>}
                      </span>
                      {external ? <ExternalLink aria-hidden className="h-4 w-4 shrink-0 text-primary" /> : <Download aria-hidden className="h-4 w-4 shrink-0 text-primary" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {moduleAssessments.length > 0 && (
          <section className="ink-texture mt-10 rounded-2xl bg-ink p-5 text-ink-foreground sm:p-6">
            <h2 className="text-xl font-bold">C&apos;est la dernière leçon de ce module</h2>
            <p className="mt-1 text-ink-foreground/80">Vérifiez ce que vous avez retenu avant de continuer.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {moduleAssessments.map((a) => (
                <Link key={a.id} href={`/evaluation/${a.id}`} className="inline-flex items-center gap-2 rounded-xl bg-ink-foreground px-4 py-2 font-bold text-ink transition-transform hover:-translate-y-px">
                  <ClipboardCheck aria-hidden className="h-4 w-4" />
                  {a.kind === "quiz" ? "QCM d'entraînement" : "Évaluation du module"}
                </Link>
              ))}
            </div>
          </section>
        )}

        <LessonFooter
          lessonId={lesson.id}
          completed={completed}
          previousHref={previous ? `/apprendre/${previous.slug}` : null}
          nextHref={next ? `/apprendre/${next.slug}` : "/etudiant/evaluations"}
          nextLabel={next ? "Leçon suivante" : "Aller aux évaluations"}
        />
      </main>
      <LessonToc lessonId={lesson.id} />
      </div>
    </ReaderShell>
  );
}
